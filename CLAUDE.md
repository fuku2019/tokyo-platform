# VRChat ワールドへ移植するときの権利とクレジット

2026-12-31 に調べた結果。法律の専門家による助言ではない。公開前に「出典」の規約を読み直す。

## 方針

- 無料で公開する。商用利用の予定はない。
- 「非公式」と、ワールドの説明文と入口のパネルの両方に書く。JR西日本が VRChat で公式の駅ワールドを運営しているので、公式と誤解されやすい。
- ワールド名とサムネイルに、JR の名前、ロゴ、「公式」を入れない。
- 店名と広告は架空のままにする。実在の店や商品のロゴを足さない。

これでリスクは下がるが、なくなるわけではない。

## 分かっていること

- **VRChat 規約 8.4**：投稿者は、ワールドのすべての要素について権利か許諾を持ち、他人の著作権や商標を侵害しないと保証する。責任は投稿者が負う。申し立てがあれば削除され、著作権侵害を繰り返すとアカウントを停止される。
- **JR東日本の許諾**：見つかった窓口は商品化用の jeki だけで、個人とは契約しない。許諾を取る前提では進められない。
- **車両と路線名**：無料のワールドについての公的な判断は見つかっていない。模型の販売についての国の回答（2025-11-21）は、著作権も商標権も侵害の可能性を否定していない。
- **建物**：建築の著作物は、同じ建物を建てるなどの例外を除いて自由に利用できる（著作権法46条）。看板やロゴの商標は別の問題。

## 移植前に直す・確認する

- [x] 実在の名前やそれに似た名前を変えた：新聞は「電気街日報」、カラオケは「うたごえ電波堂」、水族館は「電気街水族館」。
- [ ] 「電気まつり」（`src/cityScreens.ts` と `src/stationPrint.ts`）：秋葉原電気街振興会が「秋葉原電気街まつり」を実際に開いている。似ているので、変えるほうが安全。
- [ ] 残りの架空の店名も、実在しないか1つずつ検索する。
- [ ] J-PlatPat で、JR東日本の商標（路線名、JY・JK の駅ナンバリング、E235）と車両の意匠を調べる。未確認。
- [ ] リスクをさらに下げるなら、車両番号（クハE235-12 など、`src/carbody.ts`）を消し、駅ナンバリングを独自の図柄にする。
- [ ] 本物の発車メロディ、駅の放送、録音した車両の音を足さない。今の音はコードで合成したものと、CC0 の足音だけ。
- [ ] 文字をテクスチャに焼くときは、BIZ UDGothic など OFL のフォントを指定する。今は閲覧者の PC にあるフォントで描いている。

## クレジット

VRChat に表示を任せず、ワールド内のパネルに書く。URL も文字で載せる。説明文にも短く書く。

必須：

```
非公式のファン制作です。鉄道会社および実在の店舗とは関係ありません。

原作：Tokyo Platform © 2026 norio（MIT License）
https://github.com/norio/tokyo-platform

建物：3D都市モデル（千代田区、2025年度、国土交通省 Project PLATEAU）を加工して作成
https://www.mlit.go.jp/plateau/
CC BY 4.0 https://creativecommons.org/licenses/by/4.0/

東側の線路の位置：© OpenStreetMap contributors（ODbL）
https://www.openstreetmap.org/copyright
```

- MIT License は、著作権表示と許諾文の全文（`LICENSE`）を複製物に含めることが条件。パネルの2ページ目などに全文を載せる。
- PLATEAU は、加工したことを書く。国が作ったように見せない。

任意（CC0 とパブリックドメイン。感謝として載せる）：Poly Haven、Wikimedia Commons の写真、Freesound の足音、東雲フォント。作者名は `CREDITS.md` にある。

持ち込まない：`AvatarSample_L.vrm` と MediaPipe のモデル。VRChat では使わないので、クレジットも要らない。

## 出典

- [VRChat 利用規約](https://hello.vrchat.com/legal)（2026-11-10 発効）、[著作権ポリシー](https://hello.vrchat.com/copyright)
- [jeki プロパティライセンス](https://www.jeki.co.jp/field/property/)
- [グレーゾーン解消制度の回答：鉄道模型の製作・販売](https://www.bunka.go.jp/seisaku/chosakuken/pdf/94295601_01.pdf)（著作権法と商標法）
- [著作権法](https://laws.e-gov.go.jp/law/345AC0000000048)
- [PLATEAU サイトポリシー](https://www.mlit.go.jp/plateau/site-policy/)
- [OpenStreetMap 帰属表示ガイドライン](https://osmfoundation.org/wiki/Licence/Attribution_Guidelines)（ゲームはクレジット画面やメニューでもよい）
- [バーチャル広島駅 2.u](https://www.jr-odekake.net/navi/virtual-station/hiroshima/)（JR西日本の公式ワールド）
