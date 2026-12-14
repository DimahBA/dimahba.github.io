import { queryAll } from "../utils/dom.js";
import { clamp, DEGREES_TO_RADIANS, randomBetween } from "../utils/math.js";
import { prefersReducedMotion, reducedMotionQuery } from "../utils/motion.js";

// Interaction
const DRAG_THRESHOLD = 5;          // px the pointer must move before a press becomes a drag
const CLICK_BLOCK_DURATION = 250;  // ms during which the click that ends a drag is ignored

// Layout: cards are spread on a grid of slots, then randomly offset and rotated
const MAX_ROTATION = 12;           // degrees
const SPACING_X = 0.7;             // distance between slots, as a fraction of the card size
const SPACING_Y = 0.72;
const SPACING_Y_PORTRAIT = 0.95;
const MIN_SPACING_X = 0.55;
const MIN_SPACING_Y = 0.58;
const MAX_SPREAD_X = 1;            // on a wide table, slots may spread up to one card width apart
const JITTER_X = 0.18;             // random offset from the slot, as a fraction of the card size
const JITTER_Y = 0.2;
const CARD_MAX_WIDTH = 424;
const CARD_MIN_WIDTH = 240;
const CARD_MIN_WIDTH_RATIO = 0.52; // on small screens the minimum width becomes a fraction of the stage
const CARD_ASPECT_RATIO = 424 / 304;

// Physics of a throw
const GRAVITY = 2600;              // px/s²
const BOUNCE_RESTITUTION = 0.22;   // share of the vertical speed kept after a bounce
const BOUNCE_FRICTION = 0.45;      // share of the horizontal speed kept after a bounce
const BOUNCE_SPIN = 0.4;           // share of the spin kept (and reversed) after a bounce
const MIN_BOUNCE_SPEED = 90;       // px/s, below this the card stops instead of bouncing
const TOSS_DURATION = [0.5, 0.8];  // s
const DROP_HEIGHT = [0.6, 1.5];    // multiples of the stage height
const MAX_FRAME_DURATION = 1 / 30; // s, so a slow frame never teleports a card

/**
 * Turns the project cards into a table of scattered sheets of paper:
 * they fall in when the section appears, can be dragged around and tossed again.
 * JS only computes --x, --y, --rot and --z, CSS does the rendering.
 */
export function initProjectBoard({ board, tossButton })
{
    if ( ! board )
    {
        return null;
    }

    // Without animations the cards stay in their plain stacked layout
    if ( prefersReducedMotion() )
    {
        tossButton?.remove();
        return null;
    }

    const cardElements = queryAll(".card", board);

    if ( cardElements.length === 0 )
    {
        return null;
    }

    return new ProjectBoard(board, cardElements, tossButton);
}

class ProjectBoard
{
    #board;
    #section;
    #tossButton;
    #cards;
    #stage = { width: 0, height: 0 };
    #topZIndex;
    #hasDealt = false;
    #animationFrame = null;
    #lastFrameTime = 0;
    #resizeObserver;
    #abortController = new AbortController();

    constructor(board, cardElements, tossButton)
    {
        this.#board = board;
        this.#tossButton = tossButton;
        this.#cards = cardElements.map(createCard);
        this.#topZIndex = this.#cards.length;

        board.classList.add("is-stage");
        this.#section = board.closest(".board-section");
        this.#section?.classList.add("is-table");

        for ( const card of this.#cards )
        {
            this.#bindPointerEvents(card);
        }

        this.#measureStage();
        this.#layoutCards();

        this.#resizeObserver = new ResizeObserver(() =>
        {
            this.#measureStage();
            this.#layoutCards({ keepMovedCards: true });
        });
        this.#resizeObserver.observe(board);

        const { signal } = this.#abortController;
        tossButton?.addEventListener("click", () => this.toss(), { signal });

        reducedMotionQuery.addEventListener("change", event =>
        {
            if ( event.matches )
            {
                this.destroy();
            }
        }, { signal });
    }

    /**
     * Drops the cards onto the table from above (only the first time).
     */
    deal()
    {
        if ( ! this.#hasDealt )
        {
            this.#throwCards(true);
        }
    }

    /**
     * Throws the cards into a new arrangement.
     */
    toss()
    {
        this.#throwCards(! this.#hasDealt);
    }

    /**
     * Gives the board back to its plain CSS layout.
     */
    destroy()
    {
        this.#abortController.abort();
        this.#resizeObserver.disconnect();

        if ( this.#animationFrame )
        {
            cancelAnimationFrame(this.#animationFrame);
        }

        this.#animationFrame = null;
        document.documentElement.classList.remove("is-dragging");
        this.#board.classList.remove("is-stage", "is-dealt", "is-live");
        this.#section?.classList.remove("is-table");
        this.#board.style.removeProperty("--w");
        this.#board.style.removeProperty("--h");

        for ( const card of this.#cards )
        {
            card.isFlying = false;
            card.element.classList.remove("is-drag");

            for ( const property of ["--x", "--y", "--rot", "--z"] )
            {
                card.element.style.removeProperty(property);
            }

            if ( card.initialZIndex )
            {
                card.element.style.setProperty("--z", card.initialZIndex);
            }
        }

        this.#tossButton?.remove();
    }

    // ----- Layout -----

    #measureStage()
    {
        const rect = this.#board.getBoundingClientRect();
        this.#stage = { width: rect.width, height: rect.height };
    }

    #layoutCards({ keepMovedCards = false } = {})
    {
        if ( ! this.#stage.width || ! this.#stage.height )
        {
            return;
        }

        const spots = this.#computeLandingSpots();

        for ( const [index, card] of this.#cards.entries() )
        {
            const spot = spots[index];

            // A card the visitor moved stays where it is, unless it no longer fits on the table
            if ( keepMovedCards && card.wasMoved )
            {
                card.width = spot.width;
                card.height = spot.height;

                const bounds = getCardBounds(card, this.#stage);
                card.x = clamp(card.x, bounds.minX, bounds.maxX);
                card.y = clamp(card.y, bounds.minY, bounds.maxY);
            }
            else
            {
                this.#placeCard(card, spot);
            }

            paintCard(card);
        }
    }

    /**
     * Picks a random landing spot, angle and stacking order for every card.
     */
    #computeLandingSpots()
    {
        const grid = this.#fitCardsToStage();
        const { columns, rows, cardWidth, cardHeight, spacingX, spacingY } = grid;
        const originX = (this.#stage.width - grid.usedWidth) / 2 + grid.footprintWidth / 2;
        const originY = (this.#stage.height - grid.usedHeight) / 2 + grid.footprintHeight / 2;

        const slots = [];

        for ( let row = 0; row < rows; row++ )
        {
            for ( let column = 0; column < columns; column++ )
            {
                slots.push({ x: originX + column * spacingX, y: originY + row * spacingY });
            }
        }

        shuffle(slots);
        const stackOrder = shuffle(this.#cards.map((card, index) => index + 1));
        const cardHeights = this.#cards.map(card => Math.max(cardHeight, card.element.offsetHeight));

        return slots.slice(0, this.#cards.length).map((slot, index) =>
        {
            const height = cardHeights[index];
            const rotation = randomBetween(-MAX_ROTATION, MAX_ROTATION);
            const { halfWidth, halfHeight } = getRotatedHalfSize(cardWidth, height, rotation);

            const jitteredX = slot.x + randomBetween(-cardWidth * JITTER_X, cardWidth * JITTER_X);
            const jitteredY = slot.y + randomBetween(-cardHeight * JITTER_Y, cardHeight * JITTER_Y);

            return {
                centerX: clamp(jitteredX, halfWidth, Math.max(halfWidth, this.#stage.width - halfWidth)),
                centerY: clamp(jitteredY, halfHeight, Math.max(halfHeight, this.#stage.height - halfHeight)),
                rotation,
                zIndex: stackOrder[index],
                width: cardWidth,
                height,
            };
        });
    }

    /**
     * Finds the best grid and card size for the stage, then applies the card size.
     */
    #fitCardsToStage()
    {
        let grid = findBestGrid(this.#stage, this.#cards.length, CARD_ASPECT_RATIO);
        this.#applyCardSize(grid);

        // Long descriptions make some cards taller than the design: solve again with the real ratio
        const renderedAspectRatio = grid.cardWidth / this.#getTallestCardHeight();

        if ( renderedAspectRatio < CARD_ASPECT_RATIO - 0.02 )
        {
            grid = findBestGrid(this.#stage, this.#cards.length, renderedAspectRatio);
            this.#applyCardSize(grid);
        }

        return grid;
    }

    #applyCardSize(grid)
    {
        this.#board.style.setProperty("--w", `${grid.cardWidth.toFixed(1)}px`);
        this.#board.style.setProperty("--h", `${grid.cardHeight.toFixed(1)}px`);
    }

    #getTallestCardHeight()
    {
        const tallest = Math.max(0, ...this.#cards.map(card => card.element.offsetHeight));
        return tallest || 1;
    }

    #placeCard(card, spot)
    {
        card.width = spot.width;
        card.height = spot.height;
        card.x = spot.centerX - spot.width / 2;
        card.y = spot.centerY - spot.height / 2;
        card.rotation = spot.rotation;
        stopCard(card);
        this.#setZIndex(card, spot.zIndex);
    }

    #setZIndex(card, zIndex)
    {
        card.element.style.setProperty("--z", String(zIndex));
        this.#topZIndex = Math.max(this.#topZIndex, zIndex);
    }

    #bringToFront(card)
    {
        if ( card.element.style.getPropertyValue("--z") === String(this.#topZIndex) )
        {
            return;
        }

        this.#topZIndex++;
        card.element.style.setProperty("--z", String(this.#topZIndex));
    }

    // ----- Throw animation -----

    #throwCards(fromAbove)
    {
        if ( ! this.#stage.width || ! this.#stage.height )
        {
            return;
        }

        const spots = this.#computeLandingSpots();

        for ( const [index, card] of this.#cards.entries() )
        {
            // A card held by the visitor is not thrown
            if ( card.isDragging )
            {
                continue;
            }

            card.wasMoved = false;
            this.#launchCard(card, spots[index], fromAbove);
        }

        this.#hasDealt = true;
        this.#board.classList.add("is-dealt");
        this.#startAnimation();
    }

    /**
     * Computes the launch velocity that makes the card land exactly on its spot.
     */
    #launchCard(card, spot, fromAbove)
    {
        card.width = spot.width;
        card.height = spot.height;

        const targetX = spot.centerX - spot.width / 2;
        const targetY = spot.centerY - spot.height / 2;
        let flightDuration;

        if ( fromAbove )
        {
            // Dropped from a random height above the table, with no initial vertical speed
            card.y = -(this.#stage.height * randomBetween(...DROP_HEIGHT) + spot.height);
            card.x = targetX + randomBetween(-spot.width, spot.width) * 0.35;
            flightDuration = Math.sqrt((2 * (targetY - card.y)) / GRAVITY);
        }
        else
        {
            flightDuration = randomBetween(...TOSS_DURATION);
        }

        // x = x0 + vx·t  and  y = y0 + vy·t + ½·g·t², solved for vx and vy
        card.velocityX = (targetX - card.x) / flightDuration;
        card.velocityY = (targetY - card.y) / flightDuration - 0.5 * GRAVITY * flightDuration;
        card.angularVelocity = (spot.rotation - card.rotation) / flightDuration;

        card.floorY = targetY;
        card.isFlying = true;
        this.#setZIndex(card, spot.zIndex);
    }

    #startAnimation()
    {
        this.#board.classList.add("is-live");

        if ( this.#animationFrame )
        {
            return;
        }

        this.#lastFrameTime = performance.now();
        this.#animationFrame = requestAnimationFrame(time => this.#animate(time));
    }

    #animate(time)
    {
        const deltaTime = Math.min((time - this.#lastFrameTime) / 1000, MAX_FRAME_DURATION);
        this.#lastFrameTime = time;

        let isAnyCardFlying = false;

        for ( const card of this.#cards )
        {
            if ( ! card.isFlying || card.isDragging )
            {
                continue;
            }

            updateFlight(card, deltaTime, this.#stage);
            paintCard(card);
            isAnyCardFlying = isAnyCardFlying || card.isFlying;
        }

        if ( isAnyCardFlying )
        {
            this.#animationFrame = requestAnimationFrame(nextTime => this.#animate(nextTime));
        }
        else
        {
            this.#animationFrame = null;
            this.#board.classList.remove("is-live");
        }
    }

    // ----- Pointer interactions -----

    #bindPointerEvents(card)
    {
        const { signal } = this.#abortController;
        const listen = (type, handler) => card.element.addEventListener(type, handler, { signal });

        // Hovering a card with the mouse brings it to the front
        listen("pointerenter", event =>
        {
            if ( event.pointerType !== "touch" )
            {
                this.#bringToFront(card);
            }
        });

        listen("pointerdown", event => this.#onPointerDown(card, event));
        listen("pointermove", event => this.#onPointerMove(card, event));
        listen("pointerup", event => this.#onPointerUp(card, event));
        listen("pointercancel", () => this.#onPointerUp(card, null));
        listen("lostpointercapture", () => this.#onPointerUp(card, null));

        // Dropping a card must not open its link
        listen("click", event =>
        {
            if ( performance.now() < card.clickBlockedUntil )
            {
                event.preventDefault();
                event.stopPropagation();
            }
        });

        // Disable the browser's native link dragging
        listen("dragstart", event => event.preventDefault());
    }

    #onPointerDown(card, event)
    {
        const isTouch = event.pointerType === "touch";
        const isMainButton = event.isPrimary && event.button === 0;
        const hasModifierKey = event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;

        // Touch keeps scrolling the page, other buttons and modifier keys keep their browser behaviour
        if ( isTouch || ! isMainButton || hasModifierKey )
        {
            return;
        }

        try
        {
            card.element.setPointerCapture(event.pointerId);
        }
        catch
        {
            // Pointer capture is optional: dragging still works without it
        }

        card.pointerId = event.pointerId;
        card.pointerStart = { x: event.clientX, y: event.clientY };
        card.dragStart = { x: card.x, y: card.y };
        card.isDragging = false;
    }

    #onPointerMove(card, event)
    {
        if ( card.pointerId !== event.pointerId )
        {
            return;
        }

        const deltaX = event.clientX - card.pointerStart.x;
        const deltaY = event.clientY - card.pointerStart.y;

        if ( ! card.isDragging )
        {
            if ( Math.hypot(deltaX, deltaY) < DRAG_THRESHOLD )
            {
                return;
            }

            this.#startDrag(card);
        }

        const bounds = getCardBounds(card, this.#stage);
        card.x = clamp(card.dragStart.x + deltaX, bounds.minX, bounds.maxX);
        card.y = clamp(card.dragStart.y + deltaY, bounds.minY, bounds.maxY);
        paintCard(card);
    }

    #startDrag(card)
    {
        card.isDragging = true;
        card.wasMoved = true;
        stopCard(card);
        card.element.classList.add("is-drag");
        this.#bringToFront(card);
        document.documentElement.classList.add("is-dragging");
        window.getSelection()?.removeAllRanges();
    }

    #onPointerUp(card, event)
    {
        if ( card.pointerId === null || (event && card.pointerId !== event.pointerId) )
        {
            return;
        }

        try
        {
            card.element.releasePointerCapture(card.pointerId);
        }
        catch
        {
            // The pointer was already released (after a pointercancel)
        }

        card.pointerId = null;

        if ( ! card.isDragging )
        {
            return;
        }

        card.isDragging = false;
        card.element.classList.remove("is-drag");
        document.documentElement.classList.remove("is-dragging");
        card.clickBlockedUntil = performance.now() + CLICK_BLOCK_DURATION;
    }
}

function createCard(element)
{
    return {
        element,
        x: 0,
        y: 0,
        rotation: 0,
        width: 0,
        height: 0,
        velocityX: 0,
        velocityY: 0,
        angularVelocity: 0,
        floorY: 0,
        isFlying: false,
        isDragging: false,
        wasMoved: false,
        pointerId: null,
        pointerStart: null,
        dragStart: null,
        clickBlockedUntil: 0,
        initialZIndex: element.style.getPropertyValue("--z"),
    };
}

function stopCard(card)
{
    card.isFlying = false;
    card.velocityX = 0;
    card.velocityY = 0;
    card.angularVelocity = 0;
}

/**
 * Writes the card position to the DOM: the only place where it happens.
 */
function paintCard(card)
{
    const { style } = card.element;
    style.setProperty("--x", `${card.x.toFixed(1)}px`);
    style.setProperty("--y", `${card.y.toFixed(1)}px`);
    style.setProperty("--rot", `${card.rotation.toFixed(2)}deg`);
}

/**
 * Advances a flying card by one frame: gravity, table edges, bounce and landing.
 */
function updateFlight(card, deltaTime, stage)
{
    card.velocityY += GRAVITY * deltaTime;
    card.x += card.velocityX * deltaTime;
    card.y += card.velocityY * deltaTime;
    card.rotation += card.angularVelocity * deltaTime;

    const bounds = getCardBounds(card, stage);
    card.x = clamp(card.x, bounds.minX, bounds.maxX);

    const hasReachedTable = card.y >= card.floorY && card.velocityY > 0;

    if ( ! hasReachedTable )
    {
        return;
    }

    card.y = card.floorY;

    if ( card.velocityY < MIN_BOUNCE_SPEED )
    {
        stopCard(card);
        card.rotation = clamp(card.rotation, -MAX_ROTATION, MAX_ROTATION);
        return;
    }

    card.velocityY = -card.velocityY * BOUNCE_RESTITUTION;
    card.velocityX *= BOUNCE_FRICTION;
    card.angularVelocity *= -BOUNCE_SPIN;
}

/**
 * Range of x / y positions that keeps the whole rotated card on the stage.
 */
function getCardBounds(card, stage)
{
    const cos = Math.abs(Math.cos(card.rotation * DEGREES_TO_RADIANS));
    const sin = Math.abs(Math.sin(card.rotation * DEGREES_TO_RADIANS));
    const overflowX = (card.width * cos + card.height * sin - card.width) / 2;
    const overflowY = (card.width * sin + card.height * cos - card.height) / 2;

    return {
        minX: overflowX,
        maxX: Math.max(overflowX, stage.width - card.width - overflowX),
        minY: overflowY,
        maxY: Math.max(overflowY, stage.height - card.height - overflowY),
    };
}

function getRotatedHalfSize(width, height, rotation)
{
    const cos = Math.abs(Math.cos(rotation * DEGREES_TO_RADIANS));
    const sin = Math.abs(Math.sin(rotation * DEGREES_TO_RADIANS));

    return {
        halfWidth: (width * cos + height * sin) / 2,
        halfHeight: (width * sin + height * cos) / 2,
    };
}

/**
 * Tries every grid shape (1×8, 2×4, 4×2...) and keeps the one that fits best:
 * no overflow first, then the biggest cards, then the least empty space.
 */
function findBestGrid(stage, cardCount, aspectRatio)
{
    const maxEmptySlots = Math.max(1, Math.floor(cardCount / 4));
    const candidates = [];

    for ( let columns = 1; columns <= cardCount; columns++ )
    {
        const rows = Math.ceil(cardCount / columns);

        if ( columns * rows - cardCount > maxEmptySlots )
        {
            continue;
        }

        candidates.push(solveGrid(stage, columns, rows, aspectRatio));
    }

    return candidates.reduce((best, candidate) =>
    {
        if ( candidate.overflow !== best.overflow )
        {
            return candidate.overflow < best.overflow ? candidate : best;
        }

        if ( Math.abs(candidate.cardWidth - best.cardWidth) > 0.5 )
        {
            return candidate.cardWidth > best.cardWidth ? candidate : best;
        }

        return candidate.emptyArea < best.emptyArea ? candidate : best;
    });
}

/**
 * Computes the largest card size for a grid shape, taking rotation and jitter into account.
 */
function solveGrid(stage, columns, rows, aspectRatio)
{
    const cos = Math.cos(MAX_ROTATION * DEGREES_TO_RADIANS);
    const sin = Math.sin(MAX_ROTATION * DEGREES_TO_RADIANS);

    // Bounding box of a rotated and jittered card, in multiples of its width
    const boxWidthRatio = cos + sin / aspectRatio + 2 * JITTER_X;
    const boxHeightRatio = sin + cos / aspectRatio + (2 * JITTER_Y) / aspectRatio;

    const widthToFitColumns = stage.width / (boxWidthRatio + (columns - 1) * SPACING_X);
    const widthToFitRows = stage.height / (boxHeightRatio + ((rows - 1) * SPACING_Y) / aspectRatio);

    const minWidth = Math.min(CARD_MIN_WIDTH, stage.width * CARD_MIN_WIDTH_RATIO);
    const cardWidth = clamp(Math.min(widthToFitColumns, widthToFitRows), minWidth, CARD_MAX_WIDTH);
    const cardHeight = cardWidth / aspectRatio;

    // Spread the cards across the free width, but never further apart than the nominal spacing vertically
    const footprintWidth = cardWidth * boxWidthRatio;
    const footprintHeight = cardWidth * boxHeightRatio;
    const maxSpacingY = stage.height > stage.width ? SPACING_Y_PORTRAIT : SPACING_Y;

    const spacingX = columns > 1
        ? clamp((stage.width - footprintWidth) / (columns - 1), cardWidth * MIN_SPACING_X, cardWidth * MAX_SPREAD_X)
        : 0;

    const spacingY = rows > 1
        ? clamp((stage.height - footprintHeight) / (rows - 1), cardHeight * MIN_SPACING_Y, cardHeight * maxSpacingY)
        : 0;

    const usedWidth = footprintWidth + (columns - 1) * spacingX;
    const usedHeight = footprintHeight + (rows - 1) * spacingY;

    return {
        columns,
        rows,
        cardWidth,
        cardHeight,
        spacingX,
        spacingY,
        footprintWidth,
        footprintHeight,
        usedWidth,
        usedHeight,
        overflow: Math.max(0, usedWidth - stage.width) + Math.max(0, usedHeight - stage.height),
        emptyArea: Math.max(0, stage.width - usedWidth) * Math.max(0, stage.height - usedHeight),
    };
}

/**
 * Fisher–Yates shuffle, in place.
 */
function shuffle(list)
{
    for ( let i = list.length - 1; i > 0; i-- )
    {
        const j = Math.floor(Math.random() * (i + 1));
        [list[i], list[j]] = [list[j], list[i]];
    }

    return list;
}
