# ivx-plugin-weather

The weather in the car (IVX plugin 5, `system.weather`): the forecast of the car's area from MET Norway. Nobody is asked for it.
At every query the car's area is taken as it is then. It has no account and needs no key.

| Written by hand | What |
|---|---|
| `forecast/` | what the weather does: plain C++, with its tests and a mutation check |
| `system/weather/package.art` | the model |
| `apps/WeatherPlugin/impl/` | the process |
| `apps/WeatherView/impl/` | the view's node: the plugin's messages as the state |
| `web/` | the panels, a page (ivx-hmi's ivi-core/README.md): Nina Live's weather card as it is (`live/`, `web/NOTICE`), and Live's one line for Home |
| `nina/` | her two tools, reads, and her part of the prompt |
| `standin/` | a stand-in of MET Norway's service, for the tests and the emulator |
| `tests/` | its tests in ivx-hmi's rig: the check that every plugin has, its own (`tests/own/`), its looks and its manifest |
| `packaging/` | the package for each machine |

```sh
scripts/bazel test --lockfile_mode=error //...
python3 forecast/mutate.py        # by hand: each rule taken out must make a test fail
```

Not there yet, and what each waits for:

- the car's own place: the Vehicle Observer is a design; ivx-hmi's `//vehicle` has its stand-in, and `place_by_hand` in the
  state says so to the screen and to Nina

Nina reads the weather with two tools (`nina/`) and has no deed in it, so there are no rules.

`forecast/` is plain C++:

- `Forecast`: Met.no's answer read, all or nothing; the words, the step that holds now, the days, the next rain.
- `Source`: when a forecast is asked for, for where, and what becomes of the answer. It has no network of its own.

## Its tests

`//forecast:all` is what it does, alone. `//tests:weather_test` is ivx-hmi's general check of a plugin (tests/node-plugin
there: the supervisor, IVI Core with the view, the audio service, each a process of its own), and `//tests:weather_own_test`
its own, with the stand-in of the service: where the car is at each query, what the view and Home say of it. With Nina, by hand
from a checkout of ivx-hmi: `scripts/with-nina weather /path/to/this/folder` there runs `weather_with_nina` and
`weather_own_with_nina` here. `//tests:look_test` holds its views to the car's palettes (ivx-hmi's tests/theme): no colour
written but those of `tests/look.allow`, its own pages none, and `web/live-look.js` the same as every plugin's.
That is ivx-hmi's copy at the pinned commit; `.github/workflows/look.yml` says when ivx-hmi's main has gone on from it.
`//tests:schema_test`: `plugin.yaml` as ivx-hmi's `protocol/plugin.schema.json` and IVI Core's reader take it.

On every push and pull request GitHub runs `//...` against one commit of ivx-hmi, what Nina reads, and whether the generated files are as made ([the check](.github/workflows/check.yml); each run's summary names what did not run).

## Whom it asks

| In the process's environment | |
|---|---|
| `IVX_WEATHER_CONTACT` | an address or a page at which MET Norway reaches whoever runs this; its terms ask for it, and it goes out in the User-Agent. The image's setting: CMake `-DIVX_WEATHER_CONTACT=…`. **Without it the service is not asked** |
| `IVX_WEATHER_FROM` | a stand-in, `http://127.0.0.1:18005`: `weather-standin` (CMake `-DIVX_WEATHER_STANDIN=ON`), for the emulator and never for a car. Its weather is invented, and the state (`invented`), the screen and Nina say so |

## What leaves the car

- The place in whole tenths of a degree (about 11 km north to south), to one service: `api.met.no`. Nina Live asks
  Open-Meteo as well, for the chance of rain; the car does not, so that one company less learns where it is.
- A car that crosses into the next tenth keeps its forecast until it is due; two tenths on, it asks anew.
- Not before the answer's `Expires`, at least 30 minutes; after failures 1, 2, 4 up to 30 minutes.

The data are the Norwegian Meteorological Institute's, CC BY 4.0: the panel must name it.

## The model

`apps/*/lib`, `main`, `library`, `proto/` and `config/` are generated. After a change of the model, put this folder at `plugins/weather`
in a checkout of ivx-hmi with `system/ivx_plugin` linked to `plugins/common/system/ivx_plugin` and `system/vehicle_observer` to
`plugins/common/system/vehicle_observer`, and run `plugins/generate plugins/weather`.

## For an image

`CMakeLists.txt`, with the target's SDK and a checkout of ivx-hmi at `MODULE.bazel`'s commit: `-DIVX_HMI=<it>`, and
`-DIVX_WEATHER_CONTACT=…`; `-DIVX_WEATHER_STANDIN=ON` for the emulator's.

## Its package

This repository holds the source. A fleet builds the plugin itself and publishes it to its own depot, the store on its ground station
from which its cars take plugins: [theia-depot, `docs/depot.md`](https://github.com/perotheia/theia-depot/blob/main/docs/depot.md).

`packaging/package.sh` builds and packs it for one machine, with the [ivx-sdk](https://github.com/ivx-dev/ivx-sdk) that belongs to the
car's software and a checkout of ivx-hmi at the commit that `MODULE.bazel` names. All folders are whole paths:

```sh
packaging/package.sh SDK/environment-setup-corei7-64-agl-linux "$PWD" /path/to/ivx-hmi /path/to/build \
    weather VERSION corei7_64 x86_64 "ca-certificates" /path/to/out \
    -DIVX_WEATHER_CONTACT=https://YOUR/PAGE --check="$PWD/packaging/check-contact.sh"
```

That is for the emulator. For the Raspberry Pi 4 it is `environment-setup-aarch64-agl-linux` and `aarch64 aarch64`. `VERSION` is
`plugin.yaml`'s, and the process says the same. What comes out is not signed: the fleet's release key signs it when it is published.

The contact is a page of yours at which MET Norway can reach you. `packaging/check-contact.sh` stops a package that has none over https: it
would leave the car without a forecast. `//tests:contact_test` is its test.

## Licence

Apache-2.0: see `LICENSE` and `NOTICE`.
