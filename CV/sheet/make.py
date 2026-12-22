"""Builds the CV design proposal: cv.html and academic.html from one set of entries. Run: python make.py"""
from html import escape as e
from pathlib import Path

HERE = Path(__file__).parent
FROM, TO = 2022, 2027  # the strip runs from January 2022 to January 2027
NOW = (2026, 12)

# Every entry is wording already on the CVs or the portfolio.
JOBS = {
  'metricalgo': dict(when='Jul 2025 – now', who='Metricalgo', role='Software Engineer', stack='React, SSE, MySQL, Parquet, DuckDB, QuantLib', points=[
    'Built the AI research assistant of an options analytics platform in closed beta: the model sees only a summary of the backtests the user can see, every tool call is schema-checked and recorded, and credit is reserved before any provider call.',
    'Built an indexed in-memory options store, an optional Parquet and DuckDB reader that produces identical state, and a warm cache for the backtest data path, over a legacy MySQL store kept read-only.',
    'P&L and fees follow a written calculation spec, checked by an independent Decimal reference calculator, golden cases, QuantLib cross-checks and mutation tests.']),
  'middlesex': dict(when='Jun 2025 – now', note='full-time since Apr 2026', who='Middlesex University', role='UK Recruitment & Outreach Coordinator', stack='Python, Microsoft Graph, SharePoint',
    lead='I build the outreach team’s reporting chain, its data pipelines, and a SharePoint List with a Python sync engine over Microsoft Graph.', points=[
    'Reporting chain: one set of canonical tables feeds the deck, offline dashboard, staging workbook and quarterly Word draft, and every data problem gets a finding code that appears in the pack.',
    'Replacing the hand-typed activity workbook with the SharePoint List; the sync skips and reports a colleague’s newer edit instead of overwriting it.',
    'Plan and deliver talks, workshops and campus events. Joined as Outreach Contractor and Workshop Lead.']),
  'research': dict(when='Apr 2025 – now', who='Middlesex University', role='Researcher', points=[
    'Lead author of a paper on N-Person Iterated Prisoner’s Dilemma simulations, investigating the emergence of cooperation.']),
  'deliverasoft': dict(when='Mar 2025 – now', note='contract', who='DeliveraSoft', role='DevOps Engineer & Full-Stack Developer', points=[
    'Automation scripts, landing pages, data cleaning and IT consulting for small and medium-sized Italian businesses, in a two-person team.']),
  'ge': dict(when='Jun 2023 – Sep 2024', who='GE Digital, Cambridge', role='Software Engineer Intern', stack='Magik, Smallworld, MUnit, Jenkins, Bash, Groovy, Nmap, AWS', points=[
    'Maintained and enhanced the legacy Magik (Smallworld GIS) codebase: fixed bugs, improved database interactions and developed MUnit tests.',
    'Received the GE Spotlight Award, “Deliver with Focus”, for my part in the team’s December 2023 Smallworld release.',
    'Extended automated Nmap port scanning to the Jenkins pipelines that deploy to AWS, across 72 products and about 140 pipelines, working with DevOps engineers and security architects.']),
  'ambassador': dict(when='From Nov 2023', who='Middlesex University', role='Student Ambassador & Student Voice Leader', points=[
    'Represented the university at events, and took student feedback to faculty and departmental boards.']),
  'moran': dict(when='Feb 2022 – Jun 2023', who='MP Moran', role='Stock Controller', points=[
    'Managed inventory accuracy and implemented policies reducing wastage by about 12.5%.']),
}
RESEARCH = dict(when='Apr 2025 – now', who='Middlesex University', role='Lead Student Researcher', points=[
  'Designed and implemented a Python multi-agent reinforcement learning simulation to investigate the emergence of cooperative policies in complex N-player scenarios.',
  'Analysed the impact of voting mechanisms and reward structures on agent convergence, demonstrating a link between information structure and optimal policy generation.'])
# (label, start, end or None for now, extra class, month a stronger bar begins)
STRIP = [('MP Moran', (2022, 2), (2023, 6), 'past', None), ('GE Digital', (2023, 6), (2024, 9), 'past', None),
  ('DeliveraSoft, contract', (2025, 3), None, 'part', None), ('Research', (2025, 4), None, 'part', None),
  ('Middlesex, full-time from Apr 2026', (2025, 6), None, 'part', (2026, 4)), ('Metricalgo', (2025, 7), None, '', None)]
SKILLS = [('Languages', 'Python, Java, C++, JavaScript, SQL, Bash, Groovy, Magik'), ('Web and data', 'Vue.js, Node.js, Express, MongoDB, MySQL, PostgreSQL, Pandas, scikit-learn'),
  ('Delivery', 'AWS, Jenkins, GitHub Actions, Git, Nmap'), ('Testing', 'JUnit, MUnit, Catch2'),
  ('Some experience', 'TypeScript, Docker, Kubernetes, Terraform, GitLab CI, PyTorch, TensorFlow, Mocha, PHP')]
PAPER = ('Navigating the N-Person Prisoners’ Dilemma: From the Tragic Valley to the Collaborative Hill',
  'Tcaci and Huyck. Artificial Intelligence XLII (SGAI-AI 2025), Lecture Notes in Computer Science 16301, pp. 259–269. Springer. Lead author; presented at the conference.', 'https://doi.org/10.1007/978-3-032-11402-0_19')
PROJECTS = [('Machine learning digit recognition', 'Java. k-NN, MLP, SVM and ensembles written from scratch, reaching about 98.4% accuracy.'),
  ('Lesson purchase web application', 'Vue.js, Node.js and MongoDB. A single-page application with REST APIs, search as you type, sorting, filtering and form validation.')]

month = lambda ym: ((ym[0] - FROM) * 12 + ym[1] - 1) / ((TO - FROM) * 12) * 100

def strip():
  years = ''.join(f'<i style="left:{(y - FROM) / (TO - FROM) * 100:.2f}%">{y}</i>' for y in range(FROM, TO))
  rows = ''
  for label, a, b, cls, strong in STRIP:
    x, end = month(a), month((b or NOW)) + 100 / ((TO - FROM) * 12)
    heavy = f'<u style="left:{(month(strong) - x) / (end - x) * 100:.1f}%"></u>' if strong else ''
    side = 'after' if x < 40 else 'before'
    pos = f'left:{end:.2f}%' if side == 'after' else f'right:{100 - x:.2f}%'
    rows += f'<li><b class="{cls}" style="left:{x:.2f}%;width:{end - x:.2f}%">{heavy}</b><span class="{side}" style="{pos}">{e(label)}</span></li>'
  return f'<figure class="strip" aria-label="The jobs below on one time line, 2022 to 2026"><ol aria-hidden="true">{rows}</ol><div class="years" aria-hidden="true">{years}</div></figure>'

def entry(j):
  note = f'<small>{e(j["note"])}</small>' if 'note' in j else ''
  lead = f'<p class="lead">{e(j["lead"])}</p>' if 'lead' in j else ''
  stack = f'<p class="stack">{e(j["stack"])}</p>' if 'stack' in j else ''
  return (f'<article><p class="when">{e(j["when"])}{note}</p><div><h3>{e(j["role"])} <span>{e(j["who"])}</span></h3>{lead}'
    f'<ul>{"".join(f"<li>{e(p)}</li>" for p in j["points"])}</ul>{stack}</div></article>')

def section(title, body): return f'<section><h2>{title}</h2>{body}</section>'
def row(when, head, text): return f'<article><p class="when">{when}</p><div><h3>{head}</h3><p>{text}</p></div></article>'

paper = section('Publication', row('2025', f'<a href="{PAPER[2]}">{PAPER[0]}</a>', PAPER[1]))
education = section('Education', row('2025', 'BSc (Hons) Computer Science, First Class <span>Middlesex University</span>', 'With Industrial Placement. AI and data science, full-stack development, software engineering, machine learning, operating systems, computer networks.')
  + row('2011 – 2016', 'IT Diploma <span>ITC Vincenzo Arangio Ruiz, Rome</span>', 'Computer science, electronics, project management and network systems.'))
skills = section('Skills', '<dl>' + ''.join(f'<dt>{a}</dt><dd>{b}</dd>' for a, b in SKILLS) + '</dl>')
projects = section('Projects', ''.join(row('', a, b) for a, b in PROJECTS))
more = section('Also', '<dl><dt>Languages</dt><dd>English and Italian, fluent. Romanian, native.</dd><dt>Awards</dt><dd>GE Spotlight Award, December 2023. District’s Best Branch, Starbucks, 2021.</dd>'
  '<dt>Training</dt><dd>Public Speaking Diploma, Level 1, The SPEAKup Challenge. Oracle Java, Methods and Inheritance.</dd></dl>')

def page(title, intro, body):
  return f'''<!doctype html>
<html lang="en-GB"><head><meta charset="utf-8"><title>{title}</title><meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&family=IBM+Plex+Sans:wght@400;500;600&family=Newsreader:ital,opsz,wght@0,6..72,400;0,6..72,500;0,6..72,600;1,6..72,300;1,6..72,400&display=swap">
<link rel="stylesheet" href="sheet.css"></head><body><main>
<header><h1>Cristian <em>“Chris”</em> Tcaci</h1><p class="contact"><span>London</span> <a href="mailto:Jeky.tck@gmail.com">Jeky.tck@gmail.com</a> <a href="https://www.linkedin.com/in/cristian-tcaci/">linkedin.com/in/cristian-tcaci</a> <a href="https://github.com/Chris0Jeky">github.com/Chris0Jeky</a></p></header>
<p class="intro">{intro}</p>
{body}
</main></body></html>
'''
jobs = lambda *k: ''.join(entry(JOBS[i]) for i in k)
INTRO = 'Software engineer working on <em>data pipelines, platforms and developer tooling</em>. At Metricalgo, an options analytics platform, I built the AI research assistant for the closed beta. At Middlesex University I built the outreach team’s reporting and data pipelines.'
ACADEMIC = 'First Class Honours Computer Science graduate with a research background in <em>multi-agent reinforcement learning</em> and experience in developing software for enterprise DevOps and cloud security environments.'
(HERE / 'cv.html').write_text(page('Cristian Tcaci, CV', INTRO, strip() + section('Experience', jobs('metricalgo', 'middlesex', 'research', 'deliverasoft', 'ge', 'ambassador', 'moran')) + paper + projects + education + skills + more), encoding='utf-8', newline='\n')
(HERE / 'academic.html').write_text(page('Cristian Tcaci, academic CV', ACADEMIC, paper + section('Research', entry(RESEARCH)) + education.replace('operating systems, computer networks.', 'operating systems, computer networks. Thesis: Emergence of Cooperation in N-Person Iterated Prisoner’s Dilemma Simulations using Multi-Agent Reinforcement Learning, supervised by Prof. Chris Huyck.')
  + section('Experience', jobs('metricalgo', 'middlesex', 'deliverasoft', 'ge')) + projects + skills + more), encoding='utf-8', newline='\n')
