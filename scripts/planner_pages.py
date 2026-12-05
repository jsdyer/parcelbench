"""Build both entry points from the same form and versioned application."""
from html import escape
from search_metadata import add_search_metadata

HOLIDAY_TITLE = "Will It Arrive by Christmas? Canada Post Delivery Calculator"
HOLIDAY_DESCRIPTION = (
    "Check whether a Canada Post parcel is expected by Christmas Eve. Compare domestic "
    "shipping prices and delivery dates using both postal codes, mailing date and box size."
)

REGULAR = """<p class="eyebrow">Parcel Bench</p><h1>{title}</h1>
<p class="intro">Which service fits your date? Would a smaller box cost less?</p>
<p>Compare eligible Canada Post consumer counter rates for a domestic parcel. No account or customer number needed.</p>
<p class="actions"><a href="./tracking/">Track a parcel</a> · <a href="#planner">Compare shipping rates</a> · <a href="#office-form">Find a post office</a></p>"""

CHRISTMAS = """<p class="eyebrow">Parcel Bench · Canada Post delivery calculator</p>
<h1>Will it arrive by Christmas?</h1>
<p class="lead">Find the least expensive Canada Post service expected to reach a Canadian address by Christmas Eve. Compare two boxes or choose an earlier arrival date.</p>
<nav class="actions" aria-label="Parcel tools"><a href="#planner">Check my parcel</a>
<a href="../">All shipping tools</a>
<a href="/topics/christmas-in-canada/">Christmas in Canada</a></nav>"""

ADVICE = """<section id="how"><h2>When should I send a Christmas parcel in Canada?</h2>
<p>Use the date you expect to hand your packed box to Canada Post. Enter both postal codes, the weight in kilograms and the outside dimensions in centimetres. Select Compare live rates to see which services are expected by December 24.</p>
<h3>What if I miss the last collection?</h3>
<p>Ask your <a href="#office-form">local post office</a> when the parcel will leave. A late drop-off, weekend or holiday can move processing to the next business day. Try that date in the calculator and compare again.</p>
<h3>Does an expected date guarantee Christmas delivery?</h3>
<p>No. Weather, service disruptions and the destination can change delivery. A service without an estimate is listed separately. Leave extra time if the parcel must arrive before someone travels.</p>
<h3>What about Christmas cards or international gifts?</h3>
<p>This calculator covers parcels within Canada. See
<a href="https://www.canadapost-postescanada.ca/cpc/en/our-company/holiday-sending-guidelines.page">Canada Post’s holiday mailing guidelines</a>
for cards and other countries. Already mailed it? <a href="../tracking/">Track your parcel</a>.</p></section>"""


def planner(template, tool, christmas=False):
    listing = dict(tool)
    title = "Canada Post Shipping Rates and Parcel Organizer · CoolCode"
    intro = REGULAR.format(title=escape(tool["title"]))
    if christmas:
        listing.update(title=HOLIDAY_TITLE, description=HOLIDAY_DESCRIPTION)
        title = HOLIDAY_TITLE + " · CoolCode"
        intro = CHRISTMAS
    slots = {
        "DESCRIPTION": escape(listing["description"], quote=True),
        "SEARCH_TITLE": title,
        "INTRO": intro,
        "HIDE_PROMO": "" if christmas else "hidden",
        "HOLIDAY_HEADING": "Your Christmas delivery date" if christmas else "Will it arrive by Christmas?",
        "ADVICE": ADVICE if christmas else '<p class="season-link"><a href="./christmas/">Will it arrive by Christmas? Canada Post delivery calculator</a></p>',
    }
    for key, value in slots.items():
        template = template.replace("{{" + key + "}}", value)
    if christmas:
        template = template.replace("<body ", '<body data-holiday-page="true" ')
        template = template.replace('href="./', 'href="../').replace('src="./', 'src="../')
        template = template.replace("</head>", '<meta property="og:image" content="https://coolcode.ca/assets/christmas-post.webp"></head>')
    return add_search_metadata(template, listing, subpath="christmas/" if christmas else "")
