#!/usr/bin/env python3
"""Builds the Kinetika style-variation prototypes (K1 Kino, K2 Tipografija, K3 Kontrastas).

Each variation is a four-page mini-site: home, admissions, study programme, news article.
Content is defined once; each variation lays it out differently. Prototype only, not production code.
Run:  python3 prototypes/kinetika/build.py
"""
from pathlib import Path

OUT = Path(__file__).parent

VARIANTS = {
    "k1-kino": {"code": "K1", "name": "Kino", "desc": "kinematografinė: nuotraukos ir vaizdo įrašai veda kiekvieną puslapį, meniu – mygtuke", "nav": "overlay", "steps": "h"},
    "k2-tipografija": {"code": "K2", "name": "Tipografija", "desc": "tipografinė: didžiulis šriftas, nuotraukų langeliai, turinio rodyklė", "nav": "inline", "steps": "c"},
    "k3-kontrastas": {"code": "K3", "name": "Kontrastas", "desc": "tamsūs kinematografiniai akcentai ir šviesūs skaitymo puslapiai", "nav": "inline", "steps": "deck"},
}
PAGES = [("index", "Pradžia"), ("stojantiesiems", "Stojantiesiems"), ("programa", "Studijų programa"), ("naujiena", "Naujiena")]

NAV = ["Stojantiesiems", "Studijos", "Mokslas", "Apie LKA", "Naujienos", "Kontaktai"]
STEPS = [
    ("01", "Atranka", "Priėmimas į LKA prasideda nuo atrankos. Atrankoje gali dalyvauti ir vienuoliktokai.", "Nuotrauka: atrankos pokalbis", "ph--purple"),
    ("02", "Sveikatos patikra", '<em class="gap">aprašymas – iš priėmimo skyriaus</em>', "Nuotrauka: fizinio pasirengimo patikra", "ph--ink"),
    ("03", "Prašymas studijuoti", '<em class="gap">aprašymas – iš priėmimo skyriaus</em>', "Nuotrauka: kariūnai auditorijoje", "ph--olive"),
    ("04", "Kvietimas studijuoti", '<em class="gap">aprašymas – iš priėmimo skyriaus</em>', "Nuotrauka: priesaika", "ph--warm"),
]
AUD = [
    ("Stojantiesiems", "Atranka, reikalavimai ir keturi žingsniai iki studijų", "ph--purple"),
    ("Tėvams", "Saugumas, perspektyvos, atsakymai", "ph--warm"),
    ("Kariams ir KAM darbuotojams", "Ištęstinės studijos, magistrantūra, doktorantūra, kursai", "ph--olive"),
    ("Mokslui ir partneriams", "Tyrimai, žurnalai, konferencijos", "ph--ink"),
    ("Žiniasklaidai", "Pranešimai, kontaktai, logotipai", "ph--grey"),
    ("Kariūnams ir darbuotojams", "Prisijungimas, biblioteka, nuorodos", "ph--purple"),
]
NEWS = [
    ("2026-12-02", "Pavyzdinė naujienos antraštė, kuri užima dvi eilutes ir nenukerpama", "ph--warm"),
    ("2026-12-01", "Trumpa pavyzdinė antraštė", "ph--purple"),
    ("2026-11-28", "Ilgesnė pavyzdinė antraštė, kad pamatytume, kaip tekstas laužomas", "ph--olive"),
]
EVENTS = [("2026-12-12", "12", "gruod.", "Renginio pavadinimas (pavyzdys)"), ("2026-12-17", "17", "gruod.", "Kitas renginys (pavyzdys)"), ("2027-01-14", "14", "saus.", "Dar vienas renginys (pavyzdys)")]
INST = ["Struktūra ir kontaktinė informacija", "Teisinė informacija", "Veiklos sritys", "Pranešėjų apsauga", "Korupcijos prevencija", "Administracinė informacija", "Paslaugos", "Atviri duomenys", "Asmens duomenų apsauga", "Nuorodos", "Dažniausiai užduodami klausimai", "Konsultavimasis su visuomene", "Karjera"]
HELP = 'Klausimai dėl atrankos: <a href="tel:+37068231072">+370 682 31 072</a> · <a href="mailto:lka.atranka@mil.lt">lka.atranka@mil.lt</a>'
LEAD = "Vienintelė aukštoji mokykla Lietuvoje, rengianti karininkus lyderius. Universitetinis išsilavinimas ir pirmasis karininko – leitenanto – laipsnis."
ABOUT = "Generolo Jono Žemaičio Lietuvos karo akademija yra vienintelė aukštoji mokykla Lietuvoje, kuri rengia karininkus lyderius, pasirengusius vadovauti Lietuvos kariuomenės padaliniams karo ir taikos metu."
FILLER = [
    "Šis pastraipos tekstas yra pavyzdinis – jis parodo, kaip atrodys ilgesnis naujienos tekstas: eilutės ilgis, tarpai tarp pastraipų ir antraščių hierarchija. Tikras turinys bus perkeltas iš dabartinės svetainės.",
    "Antroji pavyzdinė pastraipa tikrina, ar tekstą patogu skaityti telefone ir dideliame ekrane. Eilutės ilgis ribojamas, kad akis lengvai rastų kitos eilutės pradžią.",
    "Trečioji pastraipa skirta parodyti, kaip tekste atrodo <a href=\"#\">nuoroda</a>, paryškinimas ir sąrašas – visi elementai, kuriuos redaktoriai naudos kasdien.",
]

ARROW = '<svg width="20" height="20" aria-hidden="true"><use href="#i-arrow"/></svg>'
ARROW_NE = '<svg width="28" height="28" aria-hidden="true"><use href="#i-arrow-ne"/></svg>'


def sprite():
    return """<svg width="0" height="0" class="visually-hidden" aria-hidden="true">
  <symbol id="i-arrow" viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2"/></symbol>
  <symbol id="i-arrow-ne" viewBox="0 0 24 24"><path d="M7 17 17 7M9 7h8v8" fill="none" stroke="currentColor" stroke-width="2"/></symbol>
  <symbol id="i-search" viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="m16 16 4.5 4.5" stroke="currentColor" stroke-width="2"/></symbol>
  <symbol id="i-easy" viewBox="0 0 24 24"><path d="M4 5h6a2 2 0 0 1 2 2v12a2 2 0 0 0-2-2H4zM20 5h-6a2 2 0 0 0-2 2v12a2 2 0 0 1 2-2h6z" fill="none" stroke="currentColor" stroke-width="1.8"/></symbol>
  <symbol id="i-sign" viewBox="0 0 24 24"><path d="M8 13V6.5a1.5 1.5 0 0 1 3 0V12m0-6.5V5a1.5 1.5 0 0 1 3 0v7m0-5.5a1.5 1.5 0 0 1 3 0V14a6 6 0 0 1-6 6h-.5a6 6 0 0 1-4.6-2.2L4 14.5a1.5 1.5 0 0 1 2.3-1.9L8 14.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></symbol>
  <symbol id="i-pause" viewBox="0 0 24 24"><path d="M8 5v14M16 5v14" stroke="currentColor" stroke-width="3"/></symbol>
  <symbol id="i-rss" viewBox="0 0 24 24"><path d="M5 5a14 14 0 0 1 14 14M5 11a8 8 0 0 1 8 8" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="6" cy="18" r="1.6" fill="currentColor"/></symbol>
</svg>"""


def head(slug, v, page_title, css_slug=None):
    css_slug = css_slug or slug
    return f"""<!doctype html>
<html lang="lt" class="no-js">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{page_title} – {v['code']} „{v['name']}“ – Generolo Jono Žemaičio Lietuvos karo akademija</title>
<meta name="robots" content="noindex">
<link rel="preload" href="../../assets/fonts/arimo-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="../../assets/base.css">
<link rel="stylesheet" href="../../assets/modern.css">
<link rel="stylesheet" href="../kinetika-base.css">
<link rel="stylesheet" href="../{css_slug}.css">
<script src="../../assets/nav.js" defer></script>
<script src="../../assets/modern.js" defer></script>
</head>
<body class="v-{css_slug}">
{sprite()}
<a class="skip-link" href="#turinys">Pereiti prie turinio</a>
"""


def banner(v, current):
    links = " ".join(
        f'<a href="{p}.html"{" aria-current=\"page\"" if p == current else ""}>{t}</a>' for p, t in PAGES
    )
    return f"""<aside class="proto-banner" aria-label="Prototipo informacija"><p>Stilius <strong>{v['code']} – „{v['name']}“</strong> ({v['desc']}). Nuotraukos – vietos rezervavimas, tekstai – juodraštis, brūkšniniai rėmeliai – LKA dar turi pateikti duomenis. <a href="../../index.html">Visos kryptys</a></p><nav class="proto-pages" aria-label="Prototipo puslapiai">{links}</nav></aside>
"""


def header(v, active):
    inline = ""
    if v["nav"] == "inline":
        items = "".join(
            f'<li><a href="{"stojantiesiems.html" if n == "Stojantiesiems" else "#"}"{" aria-current=\"page\"" if n == active else ""}><span class="n" aria-hidden="true">0{i}</span>{n}</a></li>'
            for i, n in enumerate(NAV, 1)
        )
        inline = f'<nav class="inline-nav" aria-label="Pagrindinis meniu"><ul role="list">{items}</ul></nav>'
    main = "".join(
        f'<li style="--i:{i}"><a href="{"stojantiesiems.html" if n == "Stojantiesiems" else "#"}"><span class="n" aria-hidden="true">0{i}</span>{n}</a></li>' for i, n in enumerate(NAV, 1)
    )
    return f"""<header class="hdr">
  <div class="hdr-in">
    <a class="brand" href="index.html">
      <img src="../../assets/logo/lka-emblem.svg" alt="" width="34" height="39">
      <span class="brand-name">Generolo Jono Žemaičio<br>Lietuvos karo akademija</span>
    </a>
    {inline}
    <div class="hdr-tools">
      <span class="lang"><a href="#" aria-current="true" lang="lt">LT</a><a href="#" lang="en" hreflang="en">EN<span class="visually-hidden"> – English</span></a></span>
      <a class="icon-btn a11y-icon" href="#" aria-label="Lengvai suprantama kalba"><svg width="20" height="20" aria-hidden="true"><use href="#i-easy"/></svg></a>
      <a class="icon-btn a11y-icon" href="#" aria-label="Gestų kalba"><svg width="20" height="20" aria-hidden="true"><use href="#i-sign"/></svg></a>
      <a class="icon-btn" href="#" aria-label="Paieška"><svg width="20" height="20" aria-hidden="true"><use href="#i-search"/></svg></a>
      <a class="btn btn-gold btn-sm" href="stojantiesiems.html#registracija">Registruokis</a>
      <button class="menu-btn" type="button" data-nav-toggle aria-expanded="false" aria-controls="meniu"><span class="bars" aria-hidden="true"><i></i><i></i></span>Meniu</button>
    </div>
  </div>
</header>
<div class="menu" id="meniu" data-open="false">
  <nav class="menu-grid" aria-label="Visas meniu">
    <ol class="menu-main" role="list">{main}</ol>
    <div class="menu-side">
      <div><h2>Greitai</h2><ul role="list"><li><a href="stojantiesiems.html#registracija">Registracija atrankai</a></li><li><a href="stojantiesiems.html#kelias">Kaip stoti</a></li><li><a href="programa.html">Studijų programos</a></li><li><a href="#">Renginių kalendorius</a></li></ul></div>
      <div><h2>Prieinamumas</h2><ul role="list"><li><a href="#">Lengvai suprantama kalba</a></li><li><a href="#">Gestų kalba</a></li><li><a href="#">Informacijos rodyklė</a></li><li><a href="#">Paieška</a></li></ul></div>
      <div><h2>Kita</h2><ul role="list"><li><a href="#">Prisijungti (mano.lka.lt)</a></li><li><a href="#" lang="en" hreflang="en">English</a></li><li><a href="#">Institucinė informacija</a></li></ul></div>
      <a class="menu-feature ph ph--purple" href="stojantiesiems.html#registracija" style="--ph-x:60%;--ph-y:30%"><span class="mf-k">Registracija atrankai</span><strong>Tapk karininku, kuriuo pasitiki Lietuva</strong><span class="mf-go">Registruokis {ARROW}</span></a>
    </div>
  </nav>
</div>
"""


def footer():
    inst = "".join(f'<li><a href="#">{x}</a></li>' for x in INST)
    return f"""<footer class="ftr">
  <div class="wrap">
    <p class="slogan">Mūsų ginklas, mūsų mokslas – Lietuvai Tėvynei</p>
    <div class="ftr-grid">
      <div class="identity">
        <img src="../../assets/logo/lka-emblem.svg" alt="" width="48" height="55">
        <p class="f-name">Generolo Jono Žemaičio<br>Lietuvos karo akademija</p>
        <p><em class="gap">teisinė forma</em></p>
        <p>Šilo g. 5A, LT-10322 Vilnius</p>
        <p>Tel. <a href="tel:+37052126313">+370 5 212 6313</a><br>El. p. <a href="mailto:lka@mil.lt">lka@mil.lt</a></p>
        <p>Juridinio asmens kodas 211959040<br>Duomenys kaupiami ir saugomi: <em class="gap">registras</em></p>
      </div>
      <nav aria-labelledby="f-inst"><h2 id="f-inst" class="f-h">Institucinė informacija</h2><ul role="list" class="two-col">{inst}</ul></nav>
      <div><h2 class="f-h">Sekite mus</h2><ul role="list"><li><a href="#">Facebook</a></li><li><a href="#">Instagram</a></li><li><a href="#">YouTube</a></li></ul></div>
    </div>
    <div class="ftr-bottom">
      <p>© 2026 Generolo Jono Žemaičio Lietuvos karo akademija</p>
      <ul role="list"><li><a href="#">Prieinamumo paraiška</a></li><li><a href="#">Informacijos rodyklė</a></li><li><a href="#">Slapukai</a></li></ul>
      <p>Atnaujinta <time datetime="2026-12-02">2026-12-02</time></p>
    </div>
  </div>
</footer>
</body>
</html>
"""


def crumbs(items):
    lis = "".join(f'<li><a href="{h}">{t}</a></li>' for h, t in items[:-1])
    return f'<nav class="crumbs" aria-label="Naršymo kelias"><ol role="list">{lis}<li><span aria-current="page">{items[-1][1]}</span></li></ol></nav>'


# ---------------------------------------------------------------- shared sections
def steps_section(v, heading="Keturi žingsniai iki karininko kelio", hid="path-h"):
    cta = f'<a class="btn btn-gold" href="stojantiesiems.html#registracija">Registruokis atrankai {ARROW}</a>'
    intro = '<p class="pin-intro muted">Registracija atrankai: <em class="gap">datos tikslinamos</em></p>'
    if v["steps"] == "h":
        panels = "".join(
            f'<li class="panel"><div class="panel-media ph {c}" style="--ph-x:60%;--ph-y:30%"><span>{ph}</span></div><div class="panel-body"><span class="step-n" aria-hidden="true">{n}</span><h3>{t}</h3><p>{d}</p><p class="steps-date"><em class="gap">data</em></p></div></li>'
            for n, t, d, ph, c in STEPS
        )
        return f"""<section class="pin-h" id="kelias" aria-labelledby="{hid}">
  <div class="pin-sticky">
    <div class="pin-head">
      <div><p class="eyebrow">Stojimas · 4 žingsniai</p><h2 id="{hid}">Kelias į LKA</h2></div>
      <div class="pin-meta">{intro}<div class="progress" aria-hidden="true"><span></span></div>{cta}</div>
    </div>
    <ol class="pin-track" role="list">{panels}</ol>
    <div class="pin-foot"><p>{HELP}</p></div>
  </div>
</section>
"""
    if v["steps"] == "c":
        chap = "".join(
            f'<li class="chapter"><span class="step-n" aria-hidden="true">{n}</span><div class="chapter-body"><h3>{t}</h3><p>{d}</p><p class="steps-date"><em class="gap">data</em></p></div><div class="chapter-media ph {c}" style="--ph-x:55%;--ph-y:30%"><span>{ph}</span></div></li>'
            for n, t, d, ph, c in STEPS
        )
        rail = "".join(f'<li><span class="dot"></span>{t}</li>' for n, t, d, ph, c in STEPS)
        return f"""<section class="pin-c" id="kelias" aria-labelledby="{hid}">
  <div class="pin-sticky">
    <div class="wrap chap-grid">
      <div class="chap-side">
        <p class="eyebrow">Stojimas</p>
        <h2 id="{hid}">{heading}</h2>
        {intro}
        <ol class="chap-rail" role="list" aria-hidden="true">{rail}</ol>
        {cta}
        <p class="help muted">{HELP}</p>
      </div>
      <ol class="chapters" role="list">{chap}</ol>
    </div>
  </div>
</section>
"""
    cards = "".join(
        f'<li class="card" style="--i:{k}"><div class="card-body"><span class="step-n" aria-hidden="true">{n}</span><h3>{t}</h3><p>{d}</p><p class="steps-date"><em class="gap">data</em></p></div><div class="card-media ph {c}" style="--ph-x:50%;--ph-y:25%"><span>{ph}</span></div></li>'
        for k, (n, t, d, ph, c) in enumerate(STEPS)
    )
    return f"""<section class="sec deck-sec" id="kelias" aria-labelledby="{hid}">
  <div class="wrap deck-grid">
    <div class="deck-side">
      <p class="eyebrow">Stojimas</p>
      <h2 id="{hid}">{heading}</h2>
      {intro}
      {cta}
      <p class="help muted">{HELP}</p>
    </div>
    <ol class="deck" role="list">{cards}</ol>
  </div>
</section>
"""


def marquee():
    words = ["Lyderystė", "Garbė", "Tarnystė", "Mokslas", "Bendrystė"]
    spans = "".join(f"<span>{w}</span>" for w in words * 2)
    vis = "".join(f"<li>{w}</li>" for w in words)
    return f"""<div class="marquee" id="vertybes" role="region" aria-label="LKA vertybės (juodraštis)">
  <ul role="list" class="visually-hidden">{vis}</ul>
  <div class="marquee-track" aria-hidden="true">{spans}</div>
  <button class="pause-btn" type="button" aria-pressed="false" data-pause-target="vertybes" data-pause-text="Sustabdyti" data-play-text="Paleisti"><svg width="14" height="14" aria-hidden="true"><use href="#i-pause"/></svg><span data-label>Sustabdyti</span></button>
</div>
"""


def pause_btn(target="hero-video"):
    return f'<button class="pause-btn hero-pause" type="button" aria-pressed="false" data-pause-target="{target}" data-pause-text="Sustabdyti vaizdo įrašą" data-play-text="Paleisti vaizdo įrašą"><svg width="16" height="16" aria-hidden="true"><use href="#i-pause"/></svg><span data-label>Sustabdyti vaizdo įrašą</span></button><span id="{target}" hidden></span>'


def news_cards(cls=""):
    items = "".join(
        f'<li><article><a href="naujiena.html" class="news-card"><div class="ph {c}" style="--ratio:16/10"><span>Naujienos nuotrauka</span></div><time datetime="{d}">{d}</time><h3>{t}</h3></a></article></li>'
        for d, t, c in NEWS
    )
    return f'<ul class="news-list {cls}" role="list">{items}</ul>'


def events_list():
    li = "".join(f'<li><time datetime="{iso}"><b>{d}</b> {m}</time><a href="#">{t}</a></li>' for iso, d, m, t in EVENTS)
    return f'<ul class="event-list" role="list">{li}</ul>'


def newsletter(hid="nl-h"):
    return f"""<section class="sec nl" aria-labelledby="{hid}">
  <div class="wrap nl-grid">
    <h2 id="{hid}">Būk pirmas, kai prasideda atranka</h2>
    <form class="nl-form" action="#" method="post">
      <fieldset><legend>Ką norite gauti?</legend>
        <label><input type="checkbox" name="list" value="stojantiesiems"> Stojantiesiems</label>
        <label><input type="checkbox" name="list" value="skaitantiems"> Skaitantiems</label>
        <label><input type="checkbox" name="list" value="alumnams"> Alumnams</label>
      </fieldset>
      <div class="nl-row">
        <label for="nl-email" class="visually-hidden">El. pašto adresas</label>
        <input id="nl-email" type="email" name="email" autocomplete="email" placeholder="Jūsų el. paštas" required>
        <button class="btn btn-ink" type="submit">Prenumeruoti {ARROW}</button>
      </div>
      <a class="rss" href="#"><svg width="18" height="18" aria-hidden="true"><use href="#i-rss"/></svg>RSS naujienų srautas</a>
    </form>
  </div>
</section>
"""


def facts(items):
    return '<dl class="facts-row">' + "".join(f"<div><dt>{k}</dt><dd>{v}</dd></div>" for k, v in items) + "</dl>"


PROOF_FACTS = [("Studijų trukmė", '<em class="gap">pateiks LKA</em>'), ("Atlyginimas studijų metu", '<em class="gap">pateiks LKA</em>'), ("Tarnyba po studijų", '<em class="gap">pateiks LKA</em>')]


def stories_rail(hid="stories-h", title="Jų istorijos"):
    tones = ["ph--purple", "ph--ink", "ph--olive", "ph--warm"]
    metas = ["vardas, kursas", "vardas, laipsnis", "vardas, kursas", "vardas, absolventas"]
    li = "".join(
        f'<li><a class="story" href="#"><div class="ph {t}" style="--ratio:3/4"><span>Portretas</span></div><span class="story-q"><em class="gap">citata – laukiama turinio</em></span><span class="story-meta muted"><em class="gap">{m}</em></span></a></li>'
        for t, m in zip(tones, metas)
    )
    return f"""<section class="sec stories" aria-labelledby="{hid}">
  <div class="wrap">
    <div class="sec-head"><h2 id="{hid}">{title}</h2><a class="more" href="#">Visos istorijos {ARROW}</a></div>
    <ul class="rail" role="list" aria-label="Kariūnų ir absolventų istorijos">{li}</ul>
  </div>
</section>
"""


# ---------------------------------------------------------------- HOME
def home(slug, v):
    if slug == "k1-kino":
        posters = "".join(
            f'<li><a class="poster ph {c}" href="{"stojantiesiems.html" if i == 0 else "#"}" style="--ph-x:{40 + i * 8}%;--ph-y:20%"><span class="p-n">0{i + 1}</span><strong>{t}</strong><span class="p-d">{d}</span></a></li>'
            for i, (t, d, c) in enumerate(AUD)
        )
        body = f"""<section class="k1-hero" aria-labelledby="hero-h">
  <div class="k1-hero-media ph ph--purple" style="--ph-x:65%;--ph-y:35%"><span>Vaizdo įrašas (be garso): kariūnų rikiuotė auštant – su plakatiniu kadru</span></div>
  <div class="wrap k1-hero-in">
    <p class="eyebrow">Generolo Jono Žemaičio Lietuvos karo akademija · nuo 1919 m.</p>
    <h1 id="hero-h">Tapk karininku, kuriuo pasitiki Lietuva</h1>
    <div class="k1-hero-row"><p class="lead">{LEAD}</p><div class="actions"><a class="btn btn-gold" href="stojantiesiems.html#registracija">Registruokis atrankai {ARROW}</a><a class="btn btn-line" href="#kelias">Kaip stoti</a></div></div>
  </div>
  {pause_btn()}
</section>
<section class="sec k1-statement" aria-label="Apie LKA">
  <div class="wrap"><p class="k1-fill"><span>{ABOUT}</span></p></div>
</section>
<section class="sec k1-posters" aria-labelledby="aud-h">
  <div class="wrap"><div class="sec-head"><div><p class="eyebrow">Pradėkite čia</p><h2 id="aud-h">Kas jūs?</h2></div></div>
  <ul class="rail" role="list" aria-label="Auditorijos">{posters}</ul></div>
</section>
{steps_section(v)}
<section class="k1-proof" aria-labelledby="proof-h">
  <div class="k1-proof-media ph ph--ink" style="--ph-x:50%;--ph-y:30%"><span>Nuotrauka: leitenanto laipsnio suteikimo ceremonija</span></div>
  <div class="wrap k1-proof-in">
    <h2 id="proof-h"><span>Bakalauras</span> <span class="plus" aria-hidden="true">+</span><span class="visually-hidden"> ir </span> <span class="outline">Leitenantas</span></h2>
    {facts(PROOF_FACTS)}
  </div>
</section>
{stories_rail()}
<section class="sec k1-news" aria-labelledby="news-h">
  <div class="wrap"><div class="sec-head"><h2 id="news-h">Naujienos</h2><a class="more" href="#">Visos naujienos {ARROW}</a></div>{news_cards()}</div>
</section>
{newsletter()}"""
    elif slug == "k2-tipografija":
        rows = "".join(
            f'<li><a href="{"stojantiesiems.html" if i == 0 else "#"}"><span class="n" aria-hidden="true">0{i + 1}</span><strong>{t}</strong><span class="d">{d}</span>{ARROW_NE}</a></li>'
            for i, (t, d, c) in enumerate(AUD)
        )
        nrows = "".join(
            f'<li><a href="naujiena.html"><time datetime="{d}">{d[8:10]}.{d[5:7]}</time><span>{t}</span>{ARROW_NE}</a></li>' for d, t, c in NEWS
        )
        body = f"""<section class="k2-hero" aria-labelledby="hero-h">
  <div class="wrap">
    <p class="eyebrow">Generolo Jono Žemaičio Lietuvos karo akademija · Vilnius · nuo 1919 m.</p>
    <h1 id="hero-h" class="k2-title"><span>Tapk</span> <span class="outline">karininku,</span> <span class="pip ph ph--purple" aria-hidden="true"></span> <span>kuriuo</span> <span class="outline">pasitiki</span> <span class="accent">Lietuva.</span></h1>
    <div class="k2-hero-foot">
      <p class="lead">{LEAD}</p>
      <div class="actions"><a class="btn btn-gold" href="stojantiesiems.html#registracija">Registruokis atrankai {ARROW}</a><a class="btn btn-line" href="#kelias">Kaip stoti</a></div>
      <p class="k2-status"><span class="eyebrow">Registracija</span><em class="gap">datos tikslinamos</em></p>
    </div>
  </div>
</section>
{marquee()}
<section class="sec k2-index" aria-labelledby="aud-h">
  <div class="wrap"><div class="sec-head"><div><p class="eyebrow">(01) Pradėkite čia</p><h2 id="aud-h">Kas jūs?</h2></div></div><ol class="index" role="list">{rows}</ol></div>
</section>
{steps_section(v)}
<section class="sec k2-proof" aria-labelledby="proof-h">
  <div class="wrap">
    <p class="eyebrow">(03) Ką gausi</p>
    <h2 id="proof-h" class="k2-words"><span>Bakalauras</span> <span class="pip ph ph--ink" aria-hidden="true"></span> <span class="plus" aria-hidden="true">+</span><span class="visually-hidden"> ir </span> <span class="outline">Leitenantas</span></h2>
    <div class="k2-proof-foot"><p class="lead">{ABOUT}</p>{facts(PROOF_FACTS)}</div>
  </div>
</section>
<section class="sec k2-news" aria-labelledby="news-h">
  <div class="wrap k2-news-grid">
    <div><div class="sec-head"><div><p class="eyebrow">(04) Kas vyksta</p><h2 id="news-h">Naujienos</h2></div><a class="more" href="#">Archyvas {ARROW}</a></div><ol class="news-index" role="list">{nrows}</ol></div>
    <aside class="events" aria-labelledby="ev-h"><h3 id="ev-h">Renginiai</h3>{events_list()}<a class="more" href="#">Kalendorius {ARROW}</a></aside>
  </div>
</section>
{newsletter()}"""
    else:
        tiles = "".join(
            f'<li><a class="tile" href="{"stojantiesiems.html" if i == 0 else "#"}"><span class="n" aria-hidden="true">0{i + 1}</span><strong>{t}</strong><span class="d">{d}</span>{ARROW_NE}</a></li>'
            for i, (t, d, c) in enumerate(AUD)
        )
        body = f"""<section class="k3-hero" aria-labelledby="hero-h">
  <p class="k3-word" aria-hidden="true">Lyderiai</p>
  <div class="wrap k3-hero-grid">
    <div class="k3-hero-text">
      <p class="eyebrow">Generolo Jono Žemaičio Lietuvos karo akademija · nuo 1919 m.</p>
      <h1 id="hero-h">Tapk karininku, kuriuo pasitiki Lietuva</h1>
      <p class="lead">{LEAD}</p>
      <div class="actions"><a class="btn btn-gold" href="stojantiesiems.html#registracija">Registruokis atrankai {ARROW}</a><a class="btn btn-line" href="#kelias">Kaip stoti</a></div>
      <p class="muted k3-status">Registracija atrankai: <em class="gap">datos tikslinamos</em></p>
    </div>
    <div class="k3-video ph ph--purple" style="--ph-x:55%;--ph-y:30%"><span>Vaizdo įrašas (be garso), plakatinis kadras</span>{pause_btn()}</div>
  </div>
</section>
<section class="sec light k3-aud" aria-labelledby="aud-h">
  <div class="wrap"><div class="sec-head"><div><p class="eyebrow">Pradėkite čia</p><h2 id="aud-h">Kas jūs?</h2></div></div><ul class="tiles" role="list">{tiles}</ul></div>
</section>
{steps_section(v)}
<section class="sec light k3-proof" aria-labelledby="proof-h">
  <div class="wrap k3-proof-grid">
    <div><p class="eyebrow">Ką gausi</p><h2 id="proof-h">Bakalauras <span class="plus" aria-hidden="true">+</span><span class="visually-hidden"> ir </span> leitenantas</h2><p class="lead">{ABOUT}</p>{facts(PROOF_FACTS)}</div>
    <div class="ph ph--warm k3-proof-ph" style="--ph-x:40%;--ph-y:25%"><span>Nuotrauka: laipsnio suteikimas</span></div>
  </div>
</section>
{stories_rail()}
<section class="sec light k3-news" aria-labelledby="news-h">
  <div class="wrap"><div class="sec-head"><h2 id="news-h">Naujienos ir renginiai</h2><a class="more" href="#">Visos naujienos {ARROW}</a></div>
  <div class="k3-news-grid">{news_cards()}<aside class="events" aria-labelledby="ev-h"><h3 id="ev-h">Renginiai</h3>{events_list()}<a class="more" href="#">Kalendorius {ARROW}</a></aside></div></div>
</section>
{newsletter()}"""
    return f'<main id="turinys">\n{body}\n</main>\n'


# ---------------------------------------------------------------- INNER PAGE HERO
def inner_hero(slug, kicker, title, lead, crumb_items, ph_tone="ph--purple", chips=None, title_html=None):
    chips_html = ""
    if chips:
        chips_html = '<ul class="chips" role="list">' + "".join(f"<li>{c}</li>" for c in chips) + "</ul>"
    t = title_html or title
    if slug == "k1-kino":
        return f"""<section class="k1-page-hero" aria-labelledby="page-h">
  <div class="k1-hero-media ph {ph_tone}" style="--ph-x:60%;--ph-y:30%"><span>Viso ekrano nuotrauka</span></div>
  <div class="wrap k1-page-hero-in">{crumbs(crumb_items)}<p class="eyebrow">{kicker}</p><h1 id="page-h">{t}</h1><p class="lead">{lead}</p>{chips_html}</div>
</section>
"""
    if slug == "k2-tipografija":
        return f"""<section class="k2-page-hero" aria-labelledby="page-h">
  <div class="wrap">{crumbs(crumb_items)}<p class="eyebrow">{kicker}</p><h1 id="page-h" class="k2-page-title">{t}</h1>
  <div class="k2-page-meta"><p class="lead">{lead}</p>{chips_html}</div></div>
</section>
"""
    return f"""<section class="k3-page-hero" aria-labelledby="page-h">
  <p class="k3-word" aria-hidden="true">{kicker}</p>
  <div class="wrap k3-page-hero-grid">
    <div>{crumbs(crumb_items)}<p class="eyebrow">{kicker}</p><h1 id="page-h">{t}</h1><p class="lead">{lead}</p>{chips_html}</div>
    <div class="ph {ph_tone} k3-page-ph" style="--ph-x:55%;--ph-y:30%"><span>Nuotrauka</span></div>
  </div>
</section>
"""


def doc_layout(slug, sections, side_html, toc_label="Šiame puslapyje"):
    """sections: list of (id, title, html). K2 = sticky TOC left; K3 = light content + sticky side card; K1 = centred column."""
    blocks = "".join(f'<section class="doc-sec" id="{i}" aria-labelledby="{i}-h"><h2 id="{i}-h">{t}</h2>{h}</section>' for i, t, h in sections)
    if slug == "k2-tipografija":
        toc = "".join(f'<li><a href="#{i}"><span class="n" aria-hidden="true">{k:02d}</span>{t}</a></li>' for k, (i, t, h) in enumerate(sections, 1))
        return f"""<div class="sec k2-doc"><div class="wrap k2-doc-grid">
  <aside class="k2-toc" aria-label="{toc_label}"><p class="eyebrow">{toc_label}</p><div class="toc-progress" aria-hidden="true"><span></span></div><ol role="list">{toc}</ol>{side_html}</aside>
  <div class="k2-doc-main">{blocks}</div>
</div></div>
"""
    if slug == "k3-kontrastas":
        return f"""<div class="sec light k3-doc"><div class="wrap k3-doc-grid">
  <div class="k3-doc-main">{blocks}</div>
  <aside class="k3-side" aria-label="Svarbiausia">{side_html}</aside>
</div></div>
"""
    return f"""<div class="sec k1-doc"><div class="wrap k1-doc-in">{blocks}<aside class="k1-side" aria-label="Svarbiausia">{side_html}</aside></div></div>
"""


def side_card(title, body, cta_text="Registruokis atrankai", cta_href="stojantiesiems.html#registracija"):
    return f'<div class="side-card"><h2>{title}</h2>{body}<a class="btn btn-gold" href="{cta_href}">{cta_text} {ARROW}</a><p>Atnaujinta <time datetime="2026-12-02">2026-12-02</time></p></div>'


# ---------------------------------------------------------------- ADMISSIONS
def admissions(slug, v):
    acc = "".join(
        f'<details><summary>{t}</summary><div class="acc-body"><p><em class="gap">turinys perkeliamas iš dabartinės svetainės („{t}“)</em></p></div></details>'
        for t in ["Reikalavimai stojantiesiems", "Konkursinis balas", "Papildomi balai"]
    )
    faq = (
        '<details><summary>Ar galiu dalyvauti atrankoje, jei mokausi 11 klasėje?</summary><div class="acc-body"><p>Taip. Atrankoje gali dalyvauti ir vienuoliktokai.</p></div></details>'
        '<details><summary>Kada vyksta atranka?</summary><div class="acc-body"><p><em class="gap">datos – iš priėmimo skyriaus</em></p></div></details>'
        '<details><summary>Ką daryti, jei per dvi dienas po registracijos nesulaukiau žinutės?</summary><div class="acc-body"><p>Kreipkitės tel. <a href="tel:+37068231072">+370 682 31 072</a> arba el. paštu <a href="mailto:lka.atranka@mil.lt">lka.atranka@mil.lt</a>.</p></div></details>'
    )
    form = f"""<form class="form" action="#" method="post" novalidate>
  <div class="row">
    <div class="field"><label for="f-vardas">Vardas <span class="req" aria-hidden="true">*</span></label><input id="f-vardas" name="vardas" autocomplete="given-name" required></div>
    <div class="field"><label for="f-pavarde">Pavardė <span class="req" aria-hidden="true">*</span></label><input id="f-pavarde" name="pavarde" autocomplete="family-name" required></div>
  </div>
  <div class="row">
    <div class="field"><label for="f-email">El. paštas <span class="req" aria-hidden="true">*</span></label><input id="f-email" name="email" type="email" autocomplete="email" required></div>
    <div class="field"><label for="f-tel">Telefonas <span class="req" aria-hidden="true">*</span></label><input id="f-tel" name="tel" type="tel" autocomplete="tel" required></div>
  </div>
  <div class="row">
    <div class="field"><label for="f-vieta">Gyvenamoji vieta</label><input id="f-vieta" name="vieta" autocomplete="address-level2" aria-describedby="f-vieta-h"><span class="hint" id="f-vieta-h">Tik miestas ar kaimas</span></div>
    <div class="field"><label for="f-mokykla">Mokykla ir vidurinio išsilavinimo metai</label><input id="f-mokykla" name="mokykla" aria-describedby="f-mokykla-h"><span class="hint" id="f-mokykla-h">Pvz., mokyklos pavadinimas, 2027</span></div>
  </div>
  <p class="notice">Asmens duomenų tvarkymo informacija: <em class="gap">tikslas, teisinis pagrindas, saugojimo terminas ir valdytojo kontaktai – pateiks LKA duomenų apsaugos pareigūnas</em></p>
  <div><button class="btn btn-gold" type="submit">Siųsti registraciją {ARROW}</button></div>
</form>"""
    sections = [
        ("reikalavimai", "Reikalavimai ir balai", f'<div class="acc">{acc}</div>'),
        ("registracija", "Registracija atrankai", f'<p class="muted">Užsiregistruokite į įžanginį pokalbį ir atranką. Pažymėti laukai privalomi.</p>{form}'),
        ("duk", "Dažniausi klausimai", f'<div class="acc">{faq}</div>'),
        ("kontaktai", "Kontaktai", f'<p class="lead">{HELP}</p>'),
    ]
    side = side_card("Registracija atrankai", '<p>Datos: <em class="gap">tikslinamos</em></p>', "Registruokis", "#registracija")
    hero = inner_hero(slug, "Stojimas", "Stojantiesiems", "Priėmimas į LKA prasideda nuo atrankos. Atrankoje gali dalyvauti ir vienuoliktokai.", [("index.html", "Pradžia"), ("#", "Stojantiesiems")], "ph--purple",
                      ["4 žingsniai", 'Registracija: <em class="gap">datos</em>', "Bakalauras + leitenantas"], title_html="Stojan&shy;tiesiems")
    return f'<main id="turinys">\n{hero}{steps_section(v, hid="steps-h")}{doc_layout(slug, sections, side)}</main>\n'


# ---------------------------------------------------------------- PROGRAMME
def programme(slug, v):
    mods = "".join(f'<li class="mod"><span class="n" aria-hidden="true">0{k}</span><h3><em class="gap">studijų dalykų grupė</em></h3><p class="muted"><em class="gap">aprašymas – pateiks LKA</em></p></li>' for k in range(1, 5))
    sections = [
        ("apie", "Apie studijas", f'<div class="prose"><p class="lead">{ABOUT}</p><p><em class="gap">studijų programų sąrašas ir aprašymai – iš dabartinės svetainės („Studijų programos“, „Ką studijuosi“)</em></p></div>'),
        ("faktai", "Svarbiausi faktai", facts([("Studijų forma", "Nuolatinės"), ("Ką gausi", "Bakalauro laipsnį ir leitenanto laipsnį"), ("Trukmė", '<em class="gap">pateiks LKA</em>'), ("Kreditai", '<em class="gap">pateiks LKA</em>'), ("Dėstomoji kalba", '<em class="gap">pateiks LKA</em>')])),
        ("ka-studijuosi", "Ką studijuosi", f'<ul class="mods" role="list">{mods}</ul>'),
        ("karjera", "Karjera po studijų", '<div class="prose"><p><em class="gap">turinys – iš dabartinės svetainės („Karjeros perspektyvos“)</em></p></div>'),
        ("kaip-stoti", "Kaip stoti", '<ol class="mini-steps" role="list">' + "".join(f'<li><span class="n">{n}</span>{t}</li>' for n, t, *_ in STEPS) + f'</ol><a class="more" href="stojantiesiems.html#kelias">Visa informacija stojantiesiems {ARROW}</a>'),
        ("duk", "Dažniausi klausimai", '<div class="acc"><details><summary>Ar studijos mokamos?</summary><div class="acc-body"><p><em class="gap">atsakymas – pateiks LKA</em></p></div></details><details><summary>Ar studijų metu gausiu atlyginimą?</summary><div class="acc-body"><p><em class="gap">atsakymas – pateiks LKA</em></p></div></details></div>'),
    ]
    side = side_card("Nuolatinės bakalauro studijos", "<ul role=\"list\"><li>Bakalauro + leitenanto laipsnis</li><li>Trukmė: <em class=\"gap\">pateiks LKA</em></li></ul>")
    hero = inner_hero(slug, "Studijos", "Nuolatinės bakalauro studijos", "Universitetinis išsilavinimas ir pirmasis karininko – leitenanto – laipsnis.", [("index.html", "Pradžia"), ("#", "Studijos"), ("#", "Nuolatinės bakalauro studijos")], "ph--olive",
                      ["Nuolatinės", "Bakalauras", "Leitenantas"], title_html="Nuolatinės bakalauro studijos")
    return f'<main id="turinys">\n{hero}{doc_layout(slug, sections, side)}</main>\n'


# ---------------------------------------------------------------- ARTICLE
def article(slug, v):
    body = f"""<div class="prose">
  <p class="lead">Pavyzdinis naujienos įvadas – vienas ar du sakiniai, kurie paaiškina, kas įvyko ir kodėl tai svarbu.</p>
  <p>{FILLER[0]}</p>
  <p>{FILLER[1]}</p>
  <h2>Pavyzdinė tarpinė antraštė</h2>
  <p>{FILLER[2]}</p>
  <ul><li>Pirmas sąrašo punktas</li><li>Antras sąrašo punktas</li><li>Trečias sąrašo punktas</li></ul>
</div>
<figure class="media article-fig"><div class="ph ph--olive" style="--ratio:16/9"><span>Nuotrauka su aprašu</span></div><figcaption>Nuotraukos aprašas ir autorius (pavyzdys).</figcaption></figure>
<blockquote class="pull"><p>„Pavyzdinė citata iš naujienos – paryškinta, kad skaitytojas pastebėtų svarbiausią mintį.“</p><footer class="muted"><em class="gap">vardas, pareigos</em></footer></blockquote>
<div class="prose"><p>{FILLER[0]}</p></div>
<div class="share"><span class="muted">Dalintis:</span> <a href="#">Facebook</a> <a href="#">LinkedIn</a> <a href="#">Kopijuoti nuorodą</a></div>"""
    related = f'<section class="sec related" aria-labelledby="rel-h"><div class="wrap"><div class="sec-head"><h2 id="rel-h">Kitos naujienos</h2><a class="more" href="#">Visos naujienos {ARROW}</a></div>{news_cards()}</div></section>'
    title = "Pavyzdinė naujienos antraštė, kuri užima dvi eilutes"
    hero = inner_hero(slug, "Naujienos", title, '<time datetime="2026-12-02">2026-12-02</time> · Kategorija: <a href="#">Studijos</a>', [("index.html", "Pradžia"), ("#", "Naujienos"), ("#", "Naujiena")], "ph--warm")
    if slug == "k2-tipografija":
        content = f'<div class="sec k2-article"><div class="wrap k2-article-grid"><figure class="media k2-article-hero"><div class="ph ph--warm" style="--ratio:21/9"><span>Pagrindinė naujienos nuotrauka</span></div></figure><div class="k2-article-body">{body}</div></div></div>'
    elif slug == "k3-kontrastas":
        content = f'<div class="sec light k3-article"><div class="wrap k3-article-in">{body}</div></div>'
    else:
        content = f'<div class="sec k1-article"><div class="wrap k1-article-in">{body}</div></div>'
    return f'<main id="turinys">\n{hero}<article aria-labelledby="page-h">{content}</article>{related}</main>\n'


# ---------------------------------------------------------------- PHOTO VARIANT (owner-supplied photos, not committed)
import re

PHOTOS = {
    "zygis": ("zygis", 1254, "Kariūnai su šalmais ir ginklais žygiuoja kolona miško keliu", None),
    "rikiuote": ("rikiuote", 1200, "Kariūnai su žaliomis beretėmis išsirikiavę akademijos aikštėje", "Nuotr. Eimantas Genys"),
}
HERO_BY_PAGE = {"index": ("zygis", "50% 30%"), "stojantiesiems": ("rikiuote", "50% 40%"), "programa": ("zygis", "75% 30%"), "naujiena": ("rikiuote", "30% 40%")}
ROT = {
    "poster": [("zygis", "58% 30%"), ("rikiuote", "92% 40%"), ("zygis", "86% 30%"), ("rikiuote", "58% 40%"), ("zygis", "32% 45%"), ("rikiuote", "30% 40%")],
    "panel-media": [("rikiuote", "60% 40%"), ("zygis", "56% 30%"), ("rikiuote", "92% 40%"), ("zygis", "86% 35%")],
    "story": [("zygis", "58% 18%"), ("zygis", "84% 22%"), ("rikiuote", "93% 35%"), ("rikiuote", "60% 35%")],
    "news": [("rikiuote", "50% 50%"), ("zygis", "50% 40%"), ("rikiuote", "25% 50%")],
}


def img_tag(key, pos, alt="", eager=False, sizes="100vw"):
    name, w, _, _ = PHOTOS[key]
    load = 'loading="eager" fetchpriority="high"' if eager else 'loading="lazy"'
    return (f'<img class="photo" src="../_photos/{name}-{w}.webp" srcset="../_photos/{name}-800.webp 800w, ../_photos/{name}-{w}.webp {w}w" '
            f'sizes="{sizes}" alt="{alt}" {load} decoding="async" style="object-position:{pos}">')


def with_photos(html, page):
    counters = {k: 0 for k in ROT}

    def repl(m):
        tag, cls, rest = m.group(1), m.group(2), m.group(3)
        big = None
        if "k1-hero-media" in cls:
            key, pos = HERO_BY_PAGE[page]; big = (key, pos, True)
        elif "k1-proof-media" in cls:
            key, pos = "rikiuote", "50% 50%"; big = (key, pos, False)
        elif "menu-feature" in cls:
            key, pos = "zygis", "58% 30%"
        elif "poster" in cls:
            kind = "poster"
        elif "panel-media" in cls:
            kind = "panel-media"
        elif "--ratio:3/4" in rest:
            kind = "story"
        elif "--ratio:16/10" in rest:
            kind = "news"
        elif "--ratio:16/9" in rest:
            key, pos = "zygis", "50% 40%"; big = (key, pos, False)
        else:
            return m.group(0)
        if big:
            key, pos, eager = big
            alt = PHOTOS[key][2]
            credit = f'<span class="credit">{PHOTOS[key][3]}</span>' if PHOTOS[key][3] else ""
            img = img_tag(key, pos, alt, eager) + credit
        elif "menu-feature" in cls:
            img = img_tag(key, pos, "", False, "(min-width: 64rem) 30vw, 100vw")
        else:
            seq = ROT[kind]; key, pos = seq[counters[kind] % len(seq)]; counters[kind] += 1
            img = img_tag(key, pos, "", False, "(min-width: 48rem) 33vw, 80vw")
        return f'<{tag} class="{cls} has-photo"{rest}>{img}'

    html = re.sub(r'<(div|a) class="([^"]*\bph\b[^"]*)"([^>]*)>', repl, html)
    # drop the placeholder labels inside photo frames (keep poster/menu text spans)
    html = re.sub(r'(has-photo"[^>]*>(?:<img [^>]*>)(?:<span class="credit">[^<]*</span>)?)<span>[^<]*</span>', r'\1', html)
    # no video supplied: still photo hero, so no pause control
    html = re.sub(r'<button class="pause-btn hero-pause".*?</button><span id="hero-video" hidden></span>', "", html, flags=re.S)
    html = html.replace("Nuotraukos – vietos rezervavimas", "Nuotraukos – LKA pavyzdžiai (laikomi ne viešoje saugykloje)")
    return html


def build_photo_variant():
    if not (OUT / "_photos" / "zygis-800.webp").exists():
        return 0
    v = dict(VARIANTS["k1-kino"]); slug = "k1-kino"
    d = OUT / "k1-kino-foto"; d.mkdir(exist_ok=True)
    for page, ptitle in PAGES:
        active = None
        html = head(slug, v, ptitle) + banner(v, page) + header(v, active)
        html += {"index": home, "stojantiesiems": admissions, "programa": programme, "naujiena": article}[page](slug, v)
        html += footer()
        (d / f"{page}.html").write_text(with_photos(html, page), encoding="utf-8")
    return len(PAGES)


def build():
    for slug, v in VARIANTS.items():
        d = OUT / slug
        d.mkdir(exist_ok=True)
        for page, ptitle in PAGES:
            active = "Stojantiesiems" if page == "stojantiesiems" else ("Studijos" if page == "programa" else ("Naujienos" if page == "naujiena" else None))
            html = head(slug, v, ptitle) + banner(v, page) + header(v, active)
            html += {"index": home, "stojantiesiems": admissions, "programa": programme, "naujiena": article}[page](slug, v)
            html += footer()
            (d / f"{page}.html").write_text(html, encoding="utf-8")
    n = build_photo_variant()
    print("built", len(VARIANTS) * len(PAGES), "pages" + (f" + {n} K1 photo pages (not committed)" if n else ""))


if __name__ == "__main__":
    build()
