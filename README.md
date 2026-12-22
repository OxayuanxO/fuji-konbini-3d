# 富士山と湖畔マート · Fuji Konbini 3D

[![Mt. Fuji above the konbini at noon](docs/noon.jpg)](https://oxayuanxo.github.io/fuji-konbini-3d/)

**▶ 遊玩 / Play / 遊ぶ：<https://oxayuanxo.github.io/fuji-konbini-3d/>**

[中文](#中文) · [English](#english) · [日本語](#日本語)

| 清晨 Dawn 早朝 | 黃昏 Dusk 夕暮れ | 夜景 Night 夜景 |
| --- | --- | --- |
| ![Dawn](docs/dawn.jpg) | ![Dusk](docs/dusk.jpg) | ![Night](docs/night.jpg) |

| 店內 Inside 店内 | 冷藏櫃 Coolers 冷蔵ケース | 手機 Mobile スマートフォン |
| --- | --- | --- |
| ![Store interior](docs/aisle.jpg) | ![Drink coolers](docs/cooler.jpg) | <img src="docs/mobile.jpg" alt="Mobile view" width="180"> |

## 中文

在瀏覽器裡走進河口湖站前的藍白條紋便利商店，抬頭就是整座富士山。整個作品就是一個 `index.html`，Three.js、貼圖與音效全部內嵌，下載後雙擊也能執行。

**[▶ 立即遊玩](https://oxayuanxo.github.io/fuji-konbini-3d/)**

### 特色

- 經典機位：對街人行道低角度，屋頂線落在畫面下三分之一，雪頂立在店的正上方
- 四種時段：清晨藍調時刻、正午、黃昏、夜景，光線平滑切換
- 可走入的店面：三座中島貨架、冷藏飲料櫃、便當櫃、結帳櫃檯、雜誌架、冰淇淋櫃、ATM
- 自動門會在靠近或點擊時滑開，並播放可開關的入店音
- 自動販賣機、咖啡機、收銀機等十多處可以互動

### 操作

| 動作 | 電腦 | 手機 |
| --- | --- | --- |
| 移動 | WASD 或方向鍵，Shift 快走 | 左下搖桿，可在設定改成方向鍵 |
| 轉視角 | 拖曳，或按 F 鎖定滑鼠 | 滑動畫面 |
| 互動 | 點擊物件，或按 E | 點擊物件或提示按鈕 |
| 切換時段 | 1、2、3、4 | 底部工具列 |
| 其他 | R 經典機位、B 入店音、H 隱藏介面 | 底部工具列 |

### 直接前往

| 清晨 | 正午 | 黃昏 | 夜景 | 店內 |
| --- | --- | --- | --- | --- |
| [開啟](https://oxayuanxo.github.io/fuji-konbini-3d/#time=dawn) | [開啟](https://oxayuanxo.github.io/fuji-konbini-3d/#time=noon) | [開啟](https://oxayuanxo.github.io/fuji-konbini-3d/#time=dusk) | [開啟](https://oxayuanxo.github.io/fuji-konbini-3d/#time=night) | [開啟](https://oxayuanxo.github.io/fuji-konbini-3d/#view=aisle) |

### 修改與打包

原始碼在 `src/`，修改後重新產生 `index.html`：

```sh
npm install
npm run build
```

### 說明

這是對河口湖站前風景的非官方致敬。店名「KOHAN 湖畔マート」、標誌、商品與入店旋律皆為原創虛構，與任何企業無關。地形與街景為藝術化比例。使用 [Three.js](https://threejs.org/)（MIT License）。

## English

Walk into a blue-and-white striped convenience store in front of Kawaguchiko Station, with all of Mt. Fuji rising behind it. The whole piece is one `index.html` with Three.js, textures and sound built in, so it also runs offline with a double-click.

**[▶ Play now](https://oxayuanxo.github.io/fuji-konbini-3d/)**

### Features

- Classic viewpoint: a low angle from the sidewalk across the street, with the roofline on the lower third and the snowy summit directly above the store
- Four times of day with smooth transitions: dawn (blue hour), noon, dusk and night
- A store you can walk through: three aisle shelves, drink coolers, a bento case, a checkout counter, a magazine rack, an ice cream freezer and an ATM
- Automatic doors that slide open when you approach or click, with an entry chime you can turn off
- More than ten interactive objects, including vending machines, coffee machines and registers

### Controls

| Action | Desktop | Mobile |
| --- | --- | --- |
| Move | WASD or arrow keys, Shift to walk faster | Joystick at lower left; switch to arrow buttons in settings |
| Look | Drag, or press F to lock the mouse | Swipe the screen |
| Interact | Click an object, or press E | Tap an object or its prompt |
| Time of day | 1, 2, 3, 4 | Bottom toolbar |
| Other | R classic view, B entry chime, H hide interface | Bottom toolbar |

### Jump straight in

| Dawn | Noon | Dusk | Night | Inside |
| --- | --- | --- | --- | --- |
| [Open](https://oxayuanxo.github.io/fuji-konbini-3d/#time=dawn) | [Open](https://oxayuanxo.github.io/fuji-konbini-3d/#time=noon) | [Open](https://oxayuanxo.github.io/fuji-konbini-3d/#time=dusk) | [Open](https://oxayuanxo.github.io/fuji-konbini-3d/#time=night) | [Open](https://oxayuanxo.github.io/fuji-konbini-3d/#view=aisle) |

### Edit and build

The source is in `src/`. Rebuild `index.html` after making changes:

```sh
npm install
npm run build
```

### About

This is an unofficial tribute to the scenery in front of Kawaguchiko Station. The KOHAN store name, logo, products and entry chime are original and fictional, and are not affiliated with any company. The terrain and streets use artistic proportions. The interface is in Traditional Chinese. Built with [Three.js](https://threejs.org/) (MIT License).

## 日本語

河口湖駅前にある青と白のストライプのコンビニを、ブラウザの中で歩けます。店の真後ろには富士山がそびえます。作品は `index.html` 1ファイルだけで、Three.js、テクスチャ、効果音をすべて内蔵しています。ダウンロードしてダブルクリックしても動きます。

**[▶ 今すぐ遊ぶ](https://oxayuanxo.github.io/fuji-konbini-3d/)**

### 特徴

- 定番アングル：向かいの歩道からのローアングル。屋根のラインが画面の下三分の一に重なり、雪の山頂が店の真上に見えます
- 4つの時間帯：早朝のブルーアワー、正午、夕暮れ、夜景がなめらかに切り替わります
- 店内を散策：商品棚3列、冷蔵ドリンクケース、弁当ケース、レジカウンター、雑誌棚、アイスケース、ATM
- 近づくかクリックすると開く自動ドア。入店音はオン・オフできます
- 自動販売機、コーヒーマシン、レジなど、10か所以上を操作できます

### 操作方法

| 操作 | パソコン | スマートフォン |
| --- | --- | --- |
| 移動 | WASD または矢印キー、Shift で早歩き | 左下のスティック（設定で方向ボタンに変更可） |
| 視点 | ドラッグ、または F でマウスを固定 | 画面をスワイプ |
| 調べる | 対象をクリック、または E | 対象または表示されたボタンをタップ |
| 時間帯 | 1、2、3、4 | 画面下のツールバー |
| その他 | R 定番アングル、B 入店音、H 画面表示を隠す | 画面下のツールバー |

### 場面を選んで開く

| 早朝 | 正午 | 夕暮れ | 夜景 | 店内 |
| --- | --- | --- | --- | --- |
| [開く](https://oxayuanxo.github.io/fuji-konbini-3d/#time=dawn) | [開く](https://oxayuanxo.github.io/fuji-konbini-3d/#time=noon) | [開く](https://oxayuanxo.github.io/fuji-konbini-3d/#time=dusk) | [開く](https://oxayuanxo.github.io/fuji-konbini-3d/#time=night) | [開く](https://oxayuanxo.github.io/fuji-konbini-3d/#view=aisle) |

### 編集とビルド

ソースは `src/` にあります。変更後に `index.html` を再生成してください。

```sh
npm install
npm run build
```

### この作品について

河口湖駅前の風景への非公式オマージュです。店名「KOHAN 湖畔マート」、ロゴ、商品、入店メロディーはすべてオリジナルの架空のもので、実在の企業とは関係ありません。地形と街並みは演出上の比率です。画面の表示は繁体字中国語です。[Three.js](https://threejs.org/)（MIT License）を使用しています。
