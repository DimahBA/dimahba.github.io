// Rich text format: see js/utils/rich-text.js

export const introLines = [
    ["I'm an IT student who likes cute things, music, and ", { text: "coffee!", bold: true }],
    ["This website is my attempt to recreate the peacefulness that coffee gives me in the digital world ..."],
    ["Consider it a place to take a breather .. from that constant motion of the internet."],
    ["Enjoy your stay !"],
];

// What the host says in the speech bubble, for each state of the jar
export const hostLines = {
    idle: "Ask me anything !",
    taken: "ooh, good pick ..",
    open: "I drew that doodle myself ~",
};

// `tint` is a paper colour defined in css/components.css, `art` a sprite from js/data/sprites.js
export const topics = [
    {
        id: "education",
        text: "Education",
        tint: "moss",
        art: "cap",
        answer: [
            "I completed a bachelor's degree in computer science, then followed a master's program at ",
            { text: "IP Paris", href: "https://www.ip-paris.fr/en" },
            " to pursue my passion: interaction design and XR.",
        ],
        ps: "fuelled by a lot of coffee ~",
    },
    {
        id: "experience",
        text: "Experience",
        tint: "peach",
        art: "laptop",
        answer: [
            "For my end-of-studies internship, I joined a cybersecurity startup as a UI/UX engineer. I designed new features from scratch and improved the platform's overall UX.",
        ],
        ps: "I also designed its complex data visualizations ✦",
    },
    {
        id: "projects",
        text: "Projects",
        tint: "butter",
        art: "glasses",
        answer: [
            "My biggest one is an ",
            { text: "AR guidance system for people with Parkinson's", href: "projects/ar-pathfinding.html" },
            ": it lays a walking path across their own floor. For more projects, ",
            { text: "check out the table below", href: "#work" },
            " ↓",
        ],
        ps: "it won Best Poster at IEEE ISMAR 2025 !",
    },
    {
        id: "music",
        text: "Music",
        tint: "sage",
        art: "clef",
        answer: [
            "I love music! I play piano and guitar, and my playlists swing between heavy metal, hard rock and techno.",
        ],
        ps: "the louder, the better ♪",
    },
    {
        id: "cats-dogs",
        text: "Cats or dogs?",
        tint: "tan",
        art: "cat",
        answer: [
            "Definitely cats! They make you work for their affection, and that's exactly what makes it worth it.",
        ],
        ps: "still waiting for mine ~",
    },
];
