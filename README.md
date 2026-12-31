# Curtain Control Card

[中文说明](README.zh-CN.md) · [Download](https://github.com/deepjia/curtain-control-card/releases/latest) · [Offline demo](demo.html)

Drag either panel of a center-opening curtain, or move the two rails of a day/night shade. Use a standalone dashboard card, an inline control, or a Mushroom launcher. All device commands go through Home Assistant. No external assets or build tools are required.

![Center-opening drapes, sheer fabric, and day/night controls](preview.svg)

## Install

**HACS** — Open HACS → menu → Custom repositories. Add `https://github.com/deepjia/curtain-control-card` as a **Dashboard** repository (called **Lovelace** or **Plugin** in some versions). Download Curtain Control Card, reload the dashboard and refresh the browser. This is a custom repository, not a default catalog listing.

**Manual** — Copy [curtain-control-card.js](dist/curtain-control-card.js) to `/config/www/`. Under Settings → Dashboards → Resources, add `/local/curtain-control-card.js` as a JavaScript module. Register only one copy. For manual updates, replace the file and change the URL query, for example `?v=1.1.0`.

## Add a card

Edit a dashboard, add a Manual card and paste one example. Replace the example IDs. The cover must support setting a position and report `current_position` from 0 (closed) to 100 (open).

### Center-opening curtain

```yaml
type: custom:curtain-control-card
entity: cover.example
layout: pair
```

Drag either handle out to open, in to close. Both panels use **one** cover entity. Two separate motors need a coordinated cover in HA first. Use `layout: sheer` for translucent fabric.

### Mushroom launcher

```yaml
type: custom:curtain-control-card
entity: cover.example
layout: sheer
mushroom:
  icon: mdi:curtains
  show_position_control: true
```

If [Mushroom](https://github.com/piitaya/lovelace-mushroom) is registered, its cover card becomes the launcher. Tap and hold both open this card's dialog. The built-in Details link opens HA's native controls. The plain launcher remains available without Mushroom. No global dialog override.

### Day/night shade

```yaml
type: custom:curtain-control-card
entity: cover.example_shade
layout: dual
mode_entity: select.example_modes
presets: [Night, Mixed, Day, Partial, Fully open]
note: Shade follows the last commanded value
```

With [Day Night Shade 1.1+](https://github.com/deepjia/ha-day-night-shade), omit `presets` to follow the five configured modes. Mixed and Partial show the configured shade and opening targets as captions. They refresh when the integration settings change.

The left **Open** handle moves the bottom rail. The right **Shade** handle raises the dark portion of the covered fabric. When fully open, lower the bottom rail before moving Shade. The diagram uses the reported state. With a 30% opening and 40% shade it draws 42% light fabric, 28% dark fabric and 30% exposed glass.

In dual mode, provide one cover with both position and `current_tilt_position` plus the corresponding set services. The cover or your HA template must map tilt to the **dark fraction of the remaining fabric**. Set `invert_tilt: true` if 100 means full daylight. A standard Venetian blind or two raw rail motors do not automatically have these semantics. A remembered value may be stale after moving a physical remote. The card does not create entities or issue calibration commands.

## Configuration

| Key | Default | Purpose |
| --- | --- | --- |
| `entity` | required | A position-capable cover |
| `layout` | `pair` | `pair`, `sheer` or `dual` |
| `inline` | `false` | Show the full control directly |
| `mushroom` | `false` | `true` or cover-card options for the launcher |
| `name`, `icon` | automatic | Title and launcher icon |
| `language` | HA language | `zh` or `en` |
| `mode_entity` | none | Optional `select.*` entity instead of percentage buttons |
| `presets` | all options | Exact option names in display order |
| `invert_tilt` | `false` | Invert both tilt readback and commands |
| `drape_color`, `sheer_color` | blue-grey, pearl | CSS colors for both layouts, e.g. `'#456377'` and `'#fff8e3bb'` |
| `note` | layout label | Optional short footer |

A drag previews the new position and sends one command on release. Pointer cancellation discards the preview. Use the arrow keys for 5-point steps or Home/End for the endpoints. A command preview expires after three seconds if HA has not reported the requested value. The stop button depends on the cover's reported features.

## Verification

No build step. Run `node --test tests/*.mjs` with Node 20+ and serve this repository locally with `python3 -m http.server 8000 --bind 127.0.0.1`. Open [the demo](http://127.0.0.1:8000/demo.html). It displays commands using mock entities and never connects to Home Assistant.
