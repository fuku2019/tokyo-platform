# VRChat ワールドへ移植するときの権利とクレジット

2026-12-31 に調べた結果。法律の専門家による助言ではない。公開前に「出典」の規約を読み直す。

## 方針

- 無料で公開し、収益化しない。アイテム販売、有料入場、企業案件、BOOTH での配布販売もしない。
- 「非公式」と、ワールドの説明文と入口のパネルの両方に書く。JR西日本が VRChat で公式の駅ワールドを運営しているので、公式と誤解されやすい。
- ワールド名とサムネイルに、JR の名前、ロゴ、「公式」を入れない。
- 店名と広告は架空のままにする。実在の店や商品のロゴを足さない。

これでリスクは下がるが、なくなるわけではない。

## 分かっていること

- **VRChat 規約 8.4**：投稿者は、ワールドのすべての要素について権利か許諾を持ち、他人の著作権や商標を侵害しないと保証する。責任は投稿者が負う。申し立てがあれば削除され、著作権侵害を繰り返すとアカウントを停止される。
- **VRChat 規約 12**：商用利用には VRChat との別契約が要る。
- **JR東日本の許諾**：車両や建築物の商品化の窓口はジェイアール東日本企画（jeki）。有料で、個人とは契約しない。無料のワールドが「商品化」に当たるかは書かれていない。
- **車両の再現**：実物の鉄道車両の模型を作って売る事業について、国の回答（2025-11-21）は、著作権侵害になるかは個別に裁判所が判断するとし、侵害の可能性を否定していない。
- **商標**：同じ回答は、鉄道会社名や路線名の登録商標を商品説明に載せると、製作者名を併記しても商標権侵害の可能性があるとしている。無料のワールドについての判断ではない。
- **建物**：建築の著作物は、同じ建物を建てるなどの例外を除いて自由に利用できる（著作権法46条）。看板やロゴの商標は別の問題。

## 移植前に直す・確認する

- [ ] 売店の新聞「中央日報」（`src/station.ts`）：実在の新聞名。架空の名前に変える。
- [ ] 「歌のひろば」（`src/cityAtlas.ts`）と「墨田みずべ水族館」（`src/cityScreens.ts`）：実在の「歌広場」「すみだ水族館」に似ている。変えるほうが安全。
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
