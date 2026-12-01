const searchForm = document.getElementById("search-form");
const searchInput = document.getElementById("search-input");
const suggestionButtons = document.querySelectorAll(".suggestion");
const categoryCards = document.querySelectorAll(".category-card");
const resultsContainer = document.getElementById("results-container");
const resultsEmpty = document.getElementById("results-empty");
const clearResults = document.getElementById("clear-results");
const itemsSortedElement = document.getElementById("items-sorted");
const recyclablesFoundElement = document.getElementById("recyclables-found");
const ecoScoreElement = document.getElementById("eco-score");
const navLinks = document.querySelectorAll(".nav-link");
const menuToggle = document.querySelector(".menu-toggle");
const navContainer = document.querySelector(".nav-links");

let wasteItems = [];
const exploredItemIds = new Set();
const categoryConfig = {
    Recycle: { icon: "recycle", label: "RECYCLE", className: "recycle" },
    Compost: { icon: "sprout", label: "COMPOST", className: "compost" },
    Trash: { icon: "trash-2", label: "TRASH", className: "trash" },
    Hazardous: { icon: "alert-triangle", label: "HAZARDOUS", className: "hazardous" },
    Donate: { icon: "heart-handshake", label: "DONATE", className: "donate" },
    "Compost/Recycle": { icon: "leaf", label: "COMPOST / RECYCLE", className: "compost-recycle" }
};

const icon = (name, className = "") => `<i data-lucide="${name}"${className ? ` class="${className}"` : ""} aria-hidden="true"></i>`;
const refreshIcons = (root = document) => window.lucide?.createIcons({ root });

async function loadWasteData() {
    try {
        const response = await fetch("data/waste-items.json");
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        wasteItems = await response.json();
        console.info(`EcoSort loaded ${wasteItems.length} waste items.`);
    } catch (error) {
        console.error("EcoSort could not load data/waste-items.json", error);
        resultsEmpty.innerHTML = `<div class="empty-icon">${icon("database-zap")}</div><h3>We couldn't load the item list.</h3><p>Please refresh the page and try again.</p>`;
    }
}

function normaliseText(value) {
    return String(value ?? "").toLowerCase().normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9\s]/g, " ")
        .replace(/\s+/g, " ").trim();
}

function singularise(word) {
    if (word.length > 4 && word.endsWith("ies")) return `${word.slice(0, -3)}y`;
    if (word.length > 3 && word.endsWith("s") && !word.endsWith("ss")) return word.slice(0, -1);
    return word;
}

function matchesCandidate(query, candidate) {
    const q = normaliseText(query);
    const c = normaliseText(candidate);
    if (!q || !c) return false;
    if (c.includes(q) || q.includes(c)) return true;
    const queryWords = q.split(" ").map(singularise);
    const candidateWords = c.split(" ").map(singularise);
    return queryWords.every(word => candidateWords.some(candidateWord =>
        candidateWord === word || candidateWord.startsWith(word) || word.startsWith(candidateWord)
    ));
}

function searchWasteItems(query) {
    return wasteItems.filter(item => [item.item, ...(item.aliases || [])]
        .some(candidate => matchesCandidate(query, candidate)));
}

function filterByCategory(category) {
    return wasteItems.filter(item => item.category.split("/").map(value => value.trim()).includes(category));
}

function getCategoryConfig(category) {
    return categoryConfig[category] || categoryConfig.Trash;
}

function createResultCard(item, index) {
    const config = getCategoryConfig(item.category);
    const card = document.createElement("article");
    card.className = `result-card result-${config.className}`;
    card.style.animationDelay = `${index * 0.08}s`;
    card.innerHTML = `
        <div class="result-card-top">
            <div class="result-item-icon">${icon(config.icon)}</div>
            <div class="result-category">${icon(config.icon)} ${config.label}</div>
        </div>
        <div class="result-card-body">
            <span class="result-eyebrow">WASTE ITEM</span>
            <h3>${item.item}</h3>
            <div class="result-method">
                <span class="method-icon">${icon("arrow-right")}</span>
                <div><span class="method-label">HOW TO DISPOSE</span><p>${item.method}</p></div>
            </div>
            <div class="result-info-grid">
                <div class="result-info"><span class="info-icon">${icon("lightbulb")}</span><div><span>TIP</span><p>${item.tip}</p></div></div>
                <div class="result-info"><span class="info-icon">${icon("globe")}</span><div><span>WHY?</span><p>${item.why}</p></div></div>
            </div>
        </div>`;
    return card;
}

function updateImpact(results) {
    results.forEach(item => exploredItemIds.add(normaliseText(item.item)));
    const explored = exploredItemIds.size;
    const recyclable = wasteItems.filter(item => exploredItemIds.has(normaliseText(item.item)) &&
        (item.category === "Recycle" || item.category === "Compost/Recycle")).length;
    const score = explored ? Math.round((recyclable / explored) * 100) : 0;
    animateNumber(itemsSortedElement, explored);
    animateNumber(recyclablesFoundElement, recyclable);
    animatePercentage(ecoScoreElement, score);
}

function displayResults(results, searchTerm = "") {
    resultsContainer.innerHTML = "";
    if (!results.length) {
        resultsEmpty.style.display = "block";
        resultsEmpty.innerHTML = `<div class="empty-icon">${icon("search-x")}</div><h3>We couldn't find that item.</h3><p>Try another name, a plural form, or an alternative name such as “water bottle”.</p>`;
        refreshIcons(resultsEmpty);
        return;
    }
    resultsEmpty.style.display = "none";
    const heading = document.createElement("div");
    heading.className = "results-count";
    heading.innerHTML = `<span>${results.length} ${results.length === 1 ? "result" : "results"}</span>${searchTerm ? `<strong>for “${searchTerm}”</strong>` : ""}`;
    resultsContainer.appendChild(heading);
    results.forEach((item, index) => resultsContainer.appendChild(createResultCard(item, index)));
    updateImpact(results);
    refreshIcons(resultsContainer);
}

function showResults(results, term = "") {
    displayResults(results, term);
    document.getElementById("results").scrollIntoView({ behavior: "smooth", block: "start" });
}

searchForm.addEventListener("submit", event => {
    event.preventDefault();
    const query = searchInput.value.trim();
    if (!query) return searchInput.focus();
    showResults(searchWasteItems(query), query);
});

suggestionButtons.forEach(button => button.addEventListener("click", () => {
    searchInput.value = button.textContent.trim();
    searchForm.requestSubmit();
}));

categoryCards.forEach(card => card.addEventListener("click", () => showResults(filterByCategory(card.dataset.category))));

clearResults.addEventListener("click", () => {
    searchInput.value = "";
    resultsContainer.innerHTML = "";
    resultsEmpty.style.display = "block";
    resultsEmpty.innerHTML = `<div class="empty-icon">${icon("search")}</div><h3>What are you looking for?</h3><p>Search for an everyday item above and we’ll show you where it belongs.</p>`;
    refreshIcons(resultsEmpty);
    searchInput.focus();
});

function animateNumber(element, target) {
    if (!element) return;
    const start = Number(element.textContent) || 0;
    const started = performance.now();
    const duration = 450;
    function tick(now) {
        const progress = Math.min((now - started) / duration, 1);
        element.textContent = Math.round(start + (target - start) * (1 - Math.pow(1 - progress, 3)));
        if (progress < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
}

function animatePercentage(element, target) {
    if (!element) return;
    const start = Number.parseInt(element.textContent, 10) || 0;
    const started = performance.now();
    function tick(now) {
        const progress = Math.min((now - started) / 500, 1);
        element.textContent = `${Math.round(start + (target - start) * (1 - Math.pow(1 - progress, 3)))}%`;
        if (progress < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
}

// Ten-question sorting game
const gameOptions = [...document.querySelectorAll(".game-option")];
const gameItem = document.getElementById("game-item");
const gameItemIcon = document.getElementById("game-item-icon");
const gameScore = document.getElementById("game-score");
const questionNumber = document.getElementById("question-number");
const streakElement = document.getElementById("streak");
const gameProgress = document.getElementById("game-progress");
const gameFeedback = document.getElementById("game-feedback");
const gameOptionsContainer = document.querySelector(".game-options");
const gameCard = document.querySelector(".game-card");
let gameQuestions = [];
let gameIndex = 0;
let score = 0;
let streak = 0;
let answered = false;

const categoryIcons = { Recycle: "recycle", Compost: "sprout", Trash: "trash-2", Hazardous: "alert-triangle" };
function shuffle(items) {
    const copy = [...items];
    for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
}
function acceptedCategories(item) {
    return item.category.split("/").map(value => value.trim()).filter(value => categoryIcons[value]);
}
function renderQuestion() {
    const question = gameQuestions[gameIndex];
    answered = false;
    questionNumber.textContent = gameIndex + 1;
    gameItem.textContent = question.item;
    gameItemIcon.innerHTML = icon(question.gameIcon || categoryIcons[acceptedCategories(question)[0]]);
    gameScore.textContent = score;
    streakElement.textContent = streak;
    gameProgress.style.width = `${(gameIndex / 10) * 100}%`;
    gameFeedback.innerHTML = "";
    gameFeedback.className = "game-feedback";
    gameOptionsContainer.querySelectorAll("button").forEach(button => {
        button.disabled = false;
        button.classList.remove("correct", "incorrect");
    });
    refreshIcons(gameCard);
}
function startGame() {
    const eligible = wasteItems.filter(item => acceptedCategories(item).length);
    gameQuestions = shuffle(eligible).slice(0, 10);
    gameIndex = 0;
    score = 0;
    streak = 0;
    gameOptionsContainer.style.display = "grid";
    gameCard.querySelector(".game-question").style.display = "block";
    gameCard.querySelector(".game-progress").style.display = "block";
    renderQuestion();
}
function finishGame() {
    gameProgress.style.width = "100%";
    const percentage = Math.round((score / 10) * 100);
    gameOptionsContainer.style.display = "none";
    gameCard.querySelector(".game-question").style.display = "none";
    gameCard.querySelector(".game-progress").style.display = "none";
    gameFeedback.className = "game-feedback game-result";
    gameFeedback.innerHTML = `<div class="game-result-icon">${icon(percentage >= 70 ? "trophy" : "sprout")}</div><span class="section-label">ROUND COMPLETE</span><h3>${percentage >= 80 ? "Eco expert!" : percentage >= 50 ? "Good effort!" : "Keep practising!"}</h3><p>You got <strong>${score} out of 10</strong> questions right (${percentage}%). ${percentage >= 70 ? "You know your way around waste sorting." : "A little more practice will help these choices stick."}</p><button type="button" class="primary-button" id="play-again">${icon("rotate-ccw")} Play again</button>`;
    document.getElementById("play-again").addEventListener("click", startGame);
    refreshIcons(gameFeedback);
}
function answerQuestion(button) {
    if (answered) return;
    answered = true;
    const question = gameQuestions[gameIndex];
    const correctCategories = acceptedCategories(question);
    const selected = button.dataset.answer;
    const isCorrect = correctCategories.includes(selected);
    if (isCorrect) {
        score++;
        streak++;
        button.classList.add("correct");
    } else {
        streak = 0;
        button.classList.add("incorrect");
        gameOptionsContainer.querySelector(`[data-answer="${correctCategories[0]}"]`)?.classList.add("correct");
    }
    gameOptionsContainer.querySelectorAll("button").forEach(option => option.disabled = true);
    gameScore.textContent = score;
    streakElement.textContent = streak;
    gameFeedback.className = `game-feedback ${isCorrect ? "feedback-correct" : "feedback-incorrect"}`;
    const reason = question.tip || question.why;
    gameFeedback.innerHTML = `<strong>${icon(isCorrect ? "check-circle-2" : "x-circle")} ${isCorrect ? "That's right!" : `Not quite — ${correctCategories.join(" / ")}.`}</strong><p>${reason} ${question.why}</p><button type="button" class="game-next" id="game-next">${gameIndex === 9 ? "See results" : "Next question"} ${icon("arrow-right")}</button>`;
    gameProgress.style.width = `${((gameIndex + 1) / 10) * 100}%`;
    document.getElementById("game-next").addEventListener("click", () => {
        gameIndex++;
        if (gameIndex >= 10) finishGame();
        else renderQuestion();
    });
    refreshIcons(gameFeedback);
}
gameOptions.forEach(button => button.addEventListener("click", () => answerQuestion(button)));

// Learn cards open short, readable articles in an accessible dialog.
const articles = [
    { title: "What happens to your recycling?", eyebrow: "RECYCLING 101", body: "Recycling starts with sorting materials by type. Paper, glass, metals and accepted plastics are collected, separated and processed into raw materials that manufacturers can use again. Keep items clean and dry, and check what your local collection service accepts." },
    { title: "Give organic waste a second life", eyebrow: "COMPOSTING", body: "Fruit and vegetable scraps, coffee grounds, tea leaves and many garden materials can break down into nutrient-rich compost. Mix moist kitchen scraps with dry leaves or cardboard, keep the pile aerated, and avoid meat, dairy and oils in a basic home compost pile." },
    { title: "Not everything belongs in the bin", eyebrow: "E-WASTE", body: "Phones, batteries, chargers and other electronics can contain materials that are valuable to recover and components that need careful handling. Keep them out of household rubbish and use a recognised e-waste or battery collection point. If a device still works, consider repairing, selling or donating it." },
    { title: "A few recycling myths to leave behind", eyebrow: "DID YOU KNOW?", body: "More recycling is not always better: items that are dirty, wet or made from materials your local facility cannot process may contaminate a whole batch. Plastic symbols do not guarantee local recyclability. When in doubt, check local guidance rather than wish-cycling." }
];
const learnModal = document.getElementById("learn-modal");
const modalTitle = document.getElementById("learn-modal-title");
const modalEyebrow = document.getElementById("learn-modal-eyebrow");
const modalBody = document.getElementById("learn-modal-body");
document.querySelectorAll(".learn-card").forEach((card, index) => {
    card.setAttribute("tabindex", "0");
    card.setAttribute("role", "button");
    card.addEventListener("click", () => {
        const article = articles[index];
        modalEyebrow.textContent = article.eyebrow;
        modalTitle.textContent = article.title;
        modalBody.textContent = article.body;
        learnModal.hidden = false;
        document.body.classList.add("modal-open");
        document.getElementById("learn-modal-close").focus();
    });
    card.addEventListener("keydown", event => {
        if (event.key === "Enter" || event.key === " ") { event.preventDefault(); card.click(); }
    });
});
function closeLearnModal() {
    learnModal.hidden = true;
    document.body.classList.remove("modal-open");
}
document.getElementById("learn-modal-close").addEventListener("click", closeLearnModal);
learnModal.addEventListener("click", event => { if (event.target === learnModal) closeLearnModal(); });
document.addEventListener("keydown", event => { if (event.key === "Escape" && !learnModal.hidden) closeLearnModal(); });

// Mobile navigation: toggle, close after selection, and close on Escape/outside click.
if (menuToggle && navContainer) {
    menuToggle.addEventListener("click", () => {
        const open = menuToggle.getAttribute("aria-expanded") === "true";
        menuToggle.setAttribute("aria-expanded", String(!open));
        menuToggle.setAttribute("aria-label", open ? "Open navigation menu" : "Close navigation menu");
        menuToggle.innerHTML = icon(open ? "menu" : "x");
        navContainer.classList.toggle("mobile-open", !open);
        refreshIcons(menuToggle);
    });
    navLinks.forEach(link => link.addEventListener("click", () => {
        navContainer.classList.remove("mobile-open");
        menuToggle.setAttribute("aria-expanded", "false");
        menuToggle.setAttribute("aria-label", "Open navigation menu");
        menuToggle.innerHTML = icon("menu");
        refreshIcons(menuToggle);
    }));
    document.addEventListener("keydown", event => {
        if (event.key === "Escape") {
            navContainer.classList.remove("mobile-open");
            menuToggle.setAttribute("aria-expanded", "false");
            menuToggle.setAttribute("aria-label", "Open navigation menu");
            menuToggle.innerHTML = icon("menu");
            refreshIcons(menuToggle);
        }
    });
    document.addEventListener("click", event => {
        if (!event.target.closest(".navbar")) {
            navContainer.classList.remove("mobile-open");
            menuToggle.setAttribute("aria-expanded", "false");
            menuToggle.setAttribute("aria-label", "Open navigation menu");
            menuToggle.innerHTML = icon("menu");
            refreshIcons(menuToggle);
        }
    });
}
navLinks.forEach(link => link.addEventListener("click", () => {
    navLinks.forEach(item => item.classList.remove("active"));
    link.classList.add("active");
}));

async function initialiseEcoSort() {
    await loadWasteData();
    if (wasteItems.length >= 10) startGame();
    refreshIcons();
}
initialiseEcoSort();
