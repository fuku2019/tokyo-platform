# Akihabara Station

Walk through the Yamanote and Keihin-Tōhoku Line platforms of Tokyo’s Akihabara Station at sunset in 2026 or in the summer of 2126.

[Play the demo](https://norio.github.io/tokyo-platform/) · [Start in 2126](https://norio.github.io/tokyo-platform/?year=2126)

You walk in first person. On desktop, click to start and look around with the **mouse**. Use **WASD** to move, hold **Shift** to run or **C** to crouch, press **Space** to jump, **T** to switch years, **R** to restart the walk and **H** to hide or restore the controls.

On mobile devices, move with the left stick, drag to look around and tap the arrow to jump.

Both island platforms are open. In 2026, reach the other one by climbing the stairs to platforms 5 and 6 of the Chūō-Sōbu Line, which crosses overhead, and walking down on the other side. The stairs and escalators down to the ticket gates are fenced off. By 2126 they have flooded and the stairs up have collapsed, but the tracks can be entered wherever the platform doors are gone, as they are beside the starting point. Walk or jump off the edge, wade through the water, and jump back up with **Space** at an open edge. You can’t switch years on the way across.

Tracks 1–6, their directions, line colors and station numbers follow the real station, as do the position of the Chūō-Sōbu Line above the lower platforms and the halls on both sides of it. Platforms 1–4 have their real length and taper towards their ends, where tracks 1 and 4 bend. The platform doors are numbered, placed and shaped like the real ones: car 1 is in the south, the doors of tracks 1 and 3 lie a little further north than those across the platform, the Yamanote Line has panels with small windows at cars 1, 10 and 11 and glass doors elsewhere, and the Keihin-Tōhoku Line has a fixed fence in place of car 11. Stairs, escalators and lifts stand at the cars and doors where the real ones do. As on the station’s official plan, the escalators lie in pairs, and only the northernmost way down has stairs beside a single one. The spacing of the columns and the height and shape of the riveted roof arches were measured in photos. Above platforms 1–4 the stairs lead into a corridor, from which wide stairs climb sideways to platform 5 or 6 and come up in the middle of its hall. These stairs, the corridors, the ways down, the steel frames that carry the Chūō-Sōbu Line, and the walls, shops, vending machines and open floors of platforms 5 and 6 were measured in the indoor views of Google Street View from October 2018, with the floor tiles as a scale, and compared with the official plan. The buildings at the ends of the platforms follow the 3D city model and, in the north of platforms 3 and 4, a panorama of 2019.

Some things differ on purpose. From each lower platform one flight of stairs leads to platform 5 and one to platform 6; the other stairs, the escalators, the lifts and the exits are closed. Platforms 5 and 6 are shortened, no trains run on tracks 5 and 6, the floor with the ticket gates is left out, and all shops and advertisements are fictional. Trains pass without stopping. Signs, benches, vending machines and the pipes and boxes under the roofs are placed by estimate where photos don’t show them, and so are the plain roof at the south end of platforms 3 and 4, the lower end of the ways down, the walls and doors of the buildings at the south ends, and the running times of the Yamanote Line on the columns. On platforms 5 and 6 and in the corridors, positions can be off by about half a metre, and by more at the west end. All corridors and the stairs up to them are 4.4 m wide, although the real ones towards platform 5 seem slightly wider and those towards platform 6 slightly narrower. Their ceilings are about 3.6 m high where they stand free and 3.1 m below the halls, where the real ones are up to 0.4 m higher. Shops or machines may have moved since 2018; the platform doors were added later.

The buildings in view of platforms 1–4 stand where the real ones do, with their surveyed outlines and heights. `npm run city` generates them from the 3D city model of Project PLATEAU and writes `src/cityPlan.ts`. Their facades are only modelled after the originals. Twelve buildings in the southwest are lower than in reality, because the evening sun would not reach the platforms otherwise. The tracks of the Ueno–Tokyo Line and the Tōhoku Shinkansen east of platform 4 stay empty.

In 2126, press **F** to switch all water reflections between SSR and planar.

Press **P** or click **Stats & quality** to see the render resolution and effective pixel ratio. Press **Esc** to release the pointer. On desktop, select **PixelRatio** to render at 0.50×–2.00× the viewport dimensions, subject to the GPU texture size limit. **Auto** follows the display up to 1.60× and about 3.5 million pixels. The browser remembers your selection.

## Development

Run locally with Node.js 24 and a desktop browser with WebGPU.

```sh
npm ci
npm run dev
```

[MIT License](LICENSE) · [Asset credits](CREDITS.md)
