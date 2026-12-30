// The weather's page. Whole, it is Nina Live's weather card (live/, NOTICE), which gets its forecast from this car's plugin and
// not from her panel. On Home it is one line in the Frame's head, as Live's.
const get = id => document.getElementById(id)
const full = ivx.kind !== "card"      // in the middle, or in the left window

const degrees = value => Math.round(value) + " °C"
const wet = step => step.rain > 0 ? step.rain.toFixed(1) + " mm" : ""
const words = (list, by) => list.filter(s => s).join(by)

const ready = () => ivx.state.phase === "ready"
const now = () => ivx.state.celsius === undefined ? "No forecast for now" : words([degrees(ivx.state.celsius), ivx.state.words], ", ")
function trouble() {     // why there is no forecast
    const s = ivx.state
    return ({
        notSetUp: "The weather service is not set up in this car",
        noPlace: "The car does not know where it is",
        loading: "Asking for the forecast…",
        unreachable: s.link === "refused" ? "The weather service refuses to answer" : "The weather service does not answer",
    })[s.phase] ?? ""
}

// A question to the plugin that is asked again until it is answered; only the newest counts.
function asking(operation, take) {
    let mine = 0
    return async function ask() {
        const at = ++mine
        try {
            const answer = await ivx.call(operation)
            if (at === mine) take(answer)
        } catch {
            if (at === mine) setTimeout(() => at === mine && ivx.available && ask(), 2000)
        }
    }
}

// Home: now and today, in one line.
let today = null
const askAhead = asking("ahead", answer => { today = answer.days?.[0]; show() })
const sentence = () => (ivx.state.invented ? "Stand-in: " : "") + words([now(),
    today && words([`today ${Math.round(today.low)} to ${degrees(today.high)}`, wet(today)], ", ")], "; ")

// Live's card asks its panel for a series, and hears the answer as an event of the panel's.
const panel = new EventTarget()
const tell = series => panel.dispatchEvent(new MessageEvent("ev", {data: JSON.stringify({ev: "weather_series", ...series})}))
const askSeries = asking("series", series => { if (series.hours?.length) tell(series) })
globalThis.__ninaTransport = {
    stream: () => panel,
    call: async (_, path, body) => {
        if (path !== "/api/do" || body?.action !== "weather_series") return {error: "not in this car"}
        askSeries()
        return {ok: true}
    },
    socket: () => { throw new Error("no sound here") },
}

// Live's card is as high as it likes, for a screen that stands upright; the car's is low. So the graphs get what the line on top and
// the days leave, but never less than their labels need, nor more than Live's.
const Live = {PA: 156, PB: 116, PC: 76}, Least = {PA: 66, PB: 60, PC: 24}, Rest = 34 + 6 + 74 + 3 * 6 + 14 + 2     // 6: between the line on top and the graphs
const low = () => innerHeight < Rest + 150 + 8     // a bench with a mouse has arrows under the card: what is between the graphs gives way, not their last line
// In the left window the shell's two round buttons reach below the first line: the days begin under them.
const Down = 14, under = () => innerWidth <= 600 && innerHeight >= 360
function heights() {
    const all = of => of.PA + of.PB + of.PC, share = Math.min(1, Math.max(0, (innerHeight - Rest - (under() ? Down : 0) - all(Least)) / (all(Live) - all(Least))))
    return {GAP: low() ? 5 : 6, ...Object.fromEntries(Object.keys(Live).map(k => [k, Math.round(Least[k] + share * (Live[k] - Least[k]))]))}
}

// The forecast stands on the page's own ground, the palette's, dark by night and light by day. Live draws with colours for a dark page:
// those that are lost on a light one, or pale on both, are the palette's here. By what Live writes (live/nina-weather.js, `C`): an
// attribute, a style, or a style's own words.
const palette = new CSSStyleSheet()
palette.replaceSync(`.wx { border-radius: 0 } .wx * { text-shadow: none } .now { margin-bottom: 6px } .now .big { font-weight: 400 }
    .now .what span, .src { color: var(--ivx-muted); opacity: 1 } .msg, .legend { opacity: 1 } .legend { padding-top: 6px } .src { font-size: 11px }
    svg text { font-size: 11px; fill: var(--ivx-muted) } text[style*="255, 255, 255, 0.55"] { fill: var(--ivx-muted) !important }
    text[style*="243, 238, 232"], text[style*="236, 236, 236"] { fill: var(--ivx-text) !important } text[style*="127, 176, 255"] { fill: var(--ivx-link) !important }
    tspan[style*="e0524a"] { fill: color-mix(in srgb, var(--ivx-red) 65%, var(--ivx-text)) !important } tspan[style*="4aa3df"] { fill: color-mix(in srgb, var(--ivx-blue) 65%, var(--ivx-text)) !important }
    .ax text[style*="91, 143, 217"], .ax text[style*="61, 123, 224"] { fill: color-mix(in srgb, var(--ivx-blue) 65%, var(--ivx-text)) !important }
    path[stroke$="ececec"], line[stroke$="fff"] { stroke: var(--ivx-text) } line[stroke*="(255"] { stroke: color-mix(in srgb, var(--ivx-muted) 30%, transparent) }
    path[stroke$="7fb0ff"] { stroke: var(--ivx-link) } path[stroke$="a9b24c"] { stroke: var(--ivx-green) }
    path[fill*="(210"] { fill: color-mix(in srgb, var(--ivx-muted) 26%, transparent) } rect[fill*="(0,0,0"] { fill: var(--night) }
    rect[fill*="(22"] { fill: color-mix(in srgb, var(--ivx-bg) 38%, transparent) } rect[fill$="e8f1ff"][opacity="0.75"] { fill: var(--ivx-cyan) }
    .wx :is(path[fill$="cfd3da"], path[fill$="c4c8cf"], path[fill$="aeb3bc"]) { fill: var(--cloud) } .wx g[stroke$="c4c8cf"] { stroke: var(--cloud) }
    .wx path[fill$="d9dde8"] { fill: var(--moon) } .wx circle[fill$="e8f1ff"] { fill: var(--ivx-cyan) }
    .legend span[style*="ececec"] { --c: var(--ivx-text) !important } .legend span[style*="c8ccd2"] { --c: var(--ivx-muted) !important }
    .legend span[style*="e8f1ff"] { --c: var(--ivx-cyan) !important } .legend span[style*="a9b24c"] { --c: var(--ivx-green) !important }`)

// No day is cut at the right: an hour gets as many pixels, near Live's four, as let what is seen first end with a day, or with the
// forecast. And of what a day is too narrow for, the rain is written without the chance of it, or it is left out.
function whole(card) {
    const Day = 86400e3, Hour = 3600e3, Least = 3.5, Live = 4, Before = 40       // Live's draw() puts now so far from the left
    const draw = card.draw
    card.draw = () => {
        const {hs} = card.data, width = card.root.querySelector(".scroll").clientWidth, begins = hs[0].ms, ends = hs.at(-1).ms + (hs.at(-1).h || 1) * Hour, now = Date.now()
        const fits = end => {       // the pixels of an hour with which `end` is at the right edge
            const from = width * Hour / (end - begins)
            return (now - begins) / Hour * from > Before ? (width - Before) * Hour / (end - now) : from
        }
        const midnight = new Date(now).setHours(24, 0, 0, 0), all = [ends]
        for (let i = 0; i < 12; ++i) {
            const day = new Date(midnight)
            day.setDate(day.getDate() + i)      // by the calendar: a day may have 23 hours
            if (day < ends) all.push(day.getTime())
        }
        const good = all.map(fits).filter(each => each >= Least && Number.isFinite(each)).sort((a, b) => Math.abs(Math.log(a / Live)) - Math.abs(Math.log(b / Live)))
        card.c.px_per_hour = width > 0 && good.length ? good[0] : Live
        draw.call(card)
        const svg = card.root.querySelector(".scroll svg"), wide = svg.width.baseVal.value
        const edges = [0, ...[...svg.querySelectorAll('line[y1="0"]')].map(line => line.x1.baseVal.value), wide]
        const beyond = text => {        // it is wider than its day
            const {x, width} = text.getBBox(), middle = x + width / 2
            return width > 0 && (x < Math.max(...edges.filter(at => at <= middle)) || x + width > Math.min(...edges.filter(at => at > middle)))
        }
        for (const text of svg.querySelectorAll('text[y="70"]')) if (beyond(text)) text.textContent = text.textContent.split(" · ")[0]
        for (const text of svg.querySelectorAll('text[y="13"], text[y="27"], text[y="70"]')) if (beyond(text)) text.textContent = ""
        // On this low card the graphs are near each other: of two numbers of an axis in one place the first is written.
        for (const axis of card.root.querySelectorAll(".ax")) {
            let last = -Infinity
            for (const text of [...axis.querySelectorAll("text")].sort((a, b) => a.getAttribute("y") - b.getAttribute("y")))
                if (text.getAttribute("y") - last < 11) text.textContent = ""
                else last = +text.getAttribute("y")
        }
    }
}

let card = null    // Live's, while there is a forecast
// Live's card in the car's palettes, day and night (live-look.js), once it is there
const dressed = () => Promise.all([import("./live-look.js"), import("./live/nina-ui.js")]).then(([{dress}, {sheet}]) => dress(sheet))
addEventListener("resize", () => {
    if (!card?.data) return
    card.c.heights = heights()
    card.draw()
})
async function graph() {
    if (ready()) await import("./live/nina-weather.js").then(dressed)
    if (!ready()) {
        card = null
        get("live").replaceChildren()
    } else if (!card) {
        card = document.createElement("nina-weather-card")
        card.setConfig({panel: "car", heights: heights()})
        // Live's graph takes a finger sideways alone; on this low screen it is most of what a finger finds.
        // And its first line is one row high; at its end is the way back, and what the forecast is not.
        const both = new CSSStyleSheet()
        both.replaceSync(`.scroll { touch-action: pan-x pan-y !important } .now { height: 34px; box-sizing: border-box; padding: 0 270px 0 10px; gap: 10px }
            .now .ic svg { display: block; width: 34px; height: 34px } .now .big { font-size: 30px; line-height: 1 }
            .now .what { white-space: nowrap; overflow: hidden } .now .what :is(b, span) { overflow: hidden; text-overflow: ellipsis } .now .what b { font-size: 14px; line-height: 17px } .now .what span { display: block; line-height: 16px }
            @media (max-height: 299px) { .now { height: 30px } .now .ic svg { width: 30px; height: 30px } .now .big { font-size: 26px } .now .what b { line-height: 16px } .now .what span { line-height: 14px } }
            @media (max-width: 600px) { .now { padding-right: 56px } .now .big { width: 62px } :host([marked]) .now .what span { visibility: hidden } }
            @media (max-width: 600px) and (min-height: 360px) { .now { margin-bottom: ${6 + Down}px !important } }`)
        card.shadowRoot.adoptedStyleSheets = [...card.shadowRoot.adoptedStyleSheets, both, palette]
        whole(card)
        // Live's writes its labels anew at each step of a finger; here only when the finger is at another hour, for the engine
        // keeps what is thrown away (2 MiB a drag) until this page is ended for it.
        const point = card.point
        let stands = []
        card.point = (hour, x, line) => {
            const now = [hour, line, card.root.querySelector(".scroll").scrollLeft]     // its labels keep in sight as it is scrolled
            if (now.every((what, i) => what === stands[i])) return
            stands = now
            point.call(card, hour, x, line)
        }
        mark()
        get("live").replaceChildren(card)       // it asks by itself
    } else {
        askSeries()
    }
}

function show() {
    const {invented, standIn} = ivx.state
    if (!full) return ivx.look({line: ready() ? sentence() : trouble(), standIn: ready() && invented === true})
    ivx.look({line: trouble()})      // the forecast is the card's to say
    get("caution").textContent = ready() && invented ? "Stand-in: not a real forecast" : standIn ? "Stand-in: not the car's place" : ""
    get("caution").hidden = !get("caution").textContent
    mark()
}
const mark = () => card?.toggleAttribute("marked", !get("caution").hidden)     // on a narrow page the caution has a line of the card's
document.querySelector("main").hidden = !full

ivx.addEventListener("state", () => {
    show()
    if (full) graph()
    else if (ready() && ivx.available) askAhead()
})
