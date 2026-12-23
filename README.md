# Parcel Bench

Compare eligible Canada Post consumer counter rates for domestic Canadian parcels, expected delivery dates, and a second box size. Find nearby post offices, load their opening hours and open an outlet map.

[Use Parcel Bench](https://coolcode.ca/parcelbench/)

<!-- coolcode:guide -->
Open Will it arrive by Christmas? to set December 24, or choose any arrival date. Compare the lowest quoted price expected by your date for each box. Services without dates stay separate. A missing price never counts as a saving. For each box, the longest side plus twice the other two sides must total 300 cm or less. Change the target to compare the same quote again, or find post office hours. Late in western Canada, the planner suggests the Eastern date if it is already tomorrow there. Save parcel numbers on this device to open official tracking and destination alerts.
Follow the link under Box A to test the size rules. Move the length from 100 to 101 cm in the first example to see what one extra centimetre can cost a shop shipping 100 boxes. Send the dimensions to a new quote when you want a route price.
<!-- /coolcode:guide -->

## Box size and handling

[Try the size calculator](https://coolcode.ca/parcelbench/volumetric-weight/). The comparison uses fixed September 2026 business and consumer prices checked 6 December 2026. At each Canada Post price change, compare both domestic tables, peak dates and Parcel Services Customer Guide sections 6.4 and 6.6 using the official links on that page. Update web/box-model.mjs, web/box.mjs, web/volumetric-weight/index.html and boundary tests together. The separate live quote never adds this illustrative fee. Only the four validated box fields pass in the link fragment.

[Open parcel tracking](https://coolcode.ca/parcelbench/tracking/).

## Christmas delivery

[Will it arrive by Christmas?](https://coolcode.ca/parcelbench/christmas/) sets the editable target to the next December 24, including today if it is Christmas Eve. This is a planning date. Only Canada Post’s returned domestic delivery estimates are compared against it. The gap counts calendar days. The direct link works all year. The seasonal panel also appears from November 1 through December 25 on the visitor’s calendar. The original `#christmas` shortcut still works. The build generates the standalone Christmas calculator from the same form, with a separate canonical URL, search metadata and sitemap entry.

The suggested mailing day is the later of the browser’s local day and the day in America/Toronto. On the evening of December 4, 2026 in BC, the same Canada Post request failed for December 4 and succeeded for December 5. The API did not identify a cutoff timezone. The planner therefore allows an earlier local day, explains the risk, and offers a date change after rejection. It never silently retries a different date or rewrites a saved choice. Confirm collection times with the local outlet.

The optional send-by table uses [Canada Post’s holiday guidelines](https://www.canadapost-postescanada.ca/cpc/en/our-company/holiday-sending-guidelines.page). Check that page each autumn and copy the published year, edition, zone labels and December mailing days to `holidayGuide` in `web/config.json`. Omit the table if the format changes pending review. It disappears automatically after December 24 and never supplies missing delivery dates. The live quote comparison works independently of this annual reference.

## Source and interpretation

The production JSON [Canada Post Rating API](https://developer-developpeur.canadapost-postescanada.ca/devportal-portaildesdeveloppeurs/api/overview/rating) returns eligible services with prices, taxes, adjustments, volumetric weight and optional expected delivery dates/transit times. `quoteType` is explicitly `counter`; no `customerNumber` or commercial contract is sent. We do not promise a service is available unless returned for the entered parcel. A returned guarantee flag remains subject to Canada Post conditions and service disruptions; this tool does not promise arrival or Christmas delivery.

[Post Office Services](https://developer-developpeur.canadapost-postescanada.ca/devportal-portaildesdeveloppeurs/api/overview/postoffice) searches up to ten counters and fetches hours on request. When hours are unavailable here, use the official Canada Post finder link on the outlet card before visiting. This app cannot infer that the original source omitted hours, and unavailable hours are not evidence of closure. The API supplies opening hours, not acceptance cutoffs. Maps use OpenStreetMap only when requested.

Rates and locations are queried live through CoolCode's fixed-host, bounded gateway. There is no collector or refresh schedule. Failures show an actionable error rather than sample rates. Freshness is the API retrieval time, never the static site build time. The parcel organizer opens official Canada Post tracking and delivery alerts. Optional inline events require production Tracking access and permission to offer the integration publicly. After confirming these with Canada Post, set Worker variable `CANADAPOST_PUBLIC_TRACKING=enabled` and `inlineTracking: true` in web/config.json. The fixed POST gateway accepts one PIN or notice number, returns selected scan fields, disables caching and omits addressee, signature and customer references. Public handoff works without this integration. [Developer Program terms](https://www.canadapost-postescanada.ca/information/app/drc/home) · [Tracking API](https://developer-developpeur.canadapost-postescanada.ca/devportal-portaildesdeveloppeurs/product/tracking/api/tracking-api-1.0.0).

## API keys

Store secrets in the **shared Cloudflare Worker**, never this public repository or browser code:

| Worker secret | Value |
| --- | --- |
| `CANADAPOST_CLIENT_ID` | The production Developer Portal **API Key** |
| `CANADAPOST_CLIENT_SECRET` | Its matching **API Secret** |

The customer number is separate and is not required for these consumer counter quotes. The Worker exchanges the credentials for a short-lived OAuth2 bearer token using `client_credentials` and `merchant` scope. It calls the current production JSON Rating and Post Office products, not the retired XML/Basic API. The existing Worker `DB` binding supplies shared rate limiting; no new binding is needed. Worker source is maintained in `jsdyer/jsdyer.github.io/services/cloudflare-visitor/parcel-corporate-gateway.js` and included in the generated dashboard-pasteable `worker.js`.

## Privacy

Submitting sends postal codes, packed weight, dimensions and mailing date through the gateway to Canada Post. The target date stays in the browser. No customer number, name, street address or payment data is collected. Parcel replies are not stored in the gateway's shared response cache. OAuth tokens are kept only temporarily in Worker memory and never returned to the visitor. Request inputs or secrets are not logged by the application. Hosting providers may retain ordinary access logs.

Save explicitly retains only the form on this device under `coolcode:parcelbench:plan`; Restore reloads it after refresh and Forget removes it. No cookie or account is used. JSON exports contain the entered postal codes and dated quote response. Opening a map sends the outlet coordinates to OpenStreetMap. Shared browsers share saved plans.

## Expand or customize

The [pickup guide](https://coolcode.ca/parcelbench/tracking/#pickup) explains selected [Canada Post scan events](https://www.canadapost-postescanada.ca/info/mc/business/productsservices/developers/messagescodetables.jsf#tracking_scanEvents) reviewed 23 December 2026. The choice stays on the page. A notice, transfer to an outlet and confirmation of availability are separate updates. For example, 1703 and 1701 both use TO_RETAIL but only 1701 confirms readiness at the post office.

To extend the guide, check the tracking scan table and add a label, unique string codes and original advice to `pickupEvents` in `web/tracking/pickup.mjs`. Group only codes with the same meaning. Update the review date here and in the tracking page, then run the checks below and `python3 tests/browser_smoke.py` before publishing.

Edit `web/config.json`: `presets` is an arbitrary list of labeled box dimensions (cm); `example` changes the optional starter form; `gateway` selects your own compatible deployment. The app derives preset buttons from that list and accepts any valid Canadian postal codes, weights up to 30 kg and dimensions up to 200 cm. Those input bounds do not imply every service accepts the parcel. Canada Post decides eligibility. Add a preset beyond the defaults and run the tests/build; no collector or source refresh is needed. API contract changes belong in the shared Worker and its gateway tests before updating the browser. Do not put a credential in config.

```sh
node --test tests/*.test.mjs
python3 -m unittest discover -s tests -v
python3 scripts/build.py
python3 -m http.server 8000 --directory dist
```

The offline build versions the local CSS/module/config graph together. CI tests at a project subpath and deploys `dist/` to GitHub Pages from main; no CNAME belongs in this repository. The hub lifecycle reconciles the catalogue, sitemap, generated Worker IDs, audit and watchdog inventory. This app has no scheduled workflows; the existing watchdog does not need a new collector timer.

The tracking page opens the official result for supported numbers and links directly to Canada Post for other formats, including references. Without JavaScript the direct link remains available. Parcel numbers appear in the official destination URL and may remain in browser history. Only an explicit save writes a parcel to the local list.
