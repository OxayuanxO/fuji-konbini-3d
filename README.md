# 富士山與藍白便利商店

在瀏覽器裡走進河口湖站前的藍白條紋便利商店，抬頭就是整座富士山。

![正午的經典機位](docs/preview.jpg)

整個作品就是一個 [`index.html`](index.html)：Three.js、貼圖、音效全部內嵌，不連外部網路，下載後雙擊即可執行。

## 操作

| 動作 | 電腦 | 手機 |
| --- | --- | --- |
| 移動 | WASD 或方向鍵，Shift 快走 | 左下搖桿，可在設定改成方向鍵 |
| 轉視角 | 拖曳，或按 F 鎖定滑鼠 | 滑動畫面 |
| 互動 | 點擊物件，或按 E | 點擊物件，或點提示按鈕 |
| 切換時段 | 1 清晨、2 正午、3 黃昏、4 夜景 | 底部工具列 |
| 其他 | R 回經典機位、B 入店音、H 隱藏介面 | 底部工具列 |

可互動：自動門、三台自動販賣機、收銀機、炸雞保溫櫃、咖啡機、冷藏櫃、便當櫃、冰淇淋櫃、ATM、雜誌架。

網址可帶參數，例如 `index.html#time=night&view=vend`。

- `time`：`dawn`、`noon`、`dusk`、`night`
- `view`：`hero`、`street`、`lot`、`vend`、`door`、`aisle`、`cooler`、`counter`
- `q`：`high` 或 `low`，指定畫質並關閉自動調整

## 修改與重新打包

```sh
npm install
npm run build   # 由 src/ 產生 index.html
```

| 檔案 | 內容 |
| --- | --- |
| `src/presets.js` | 四個時段的光線、天空、霧與燈光數值 |
| `src/sky.js` | 天空、雲、星月、富士山地形與積雪 |
| `src/store.js` | 店鋪外觀、內裝、商品陳列 |
| `src/town.js` | 停車場、道路、電線、民宅、車流 |
| `src/art.js` | 招牌、海報、商品包裝（`BRAND` 為店名） |
| `src/player.js` | 行走、碰撞、經典機位計算 |

## 說明

這是對河口湖站前「便利商店與富士山同框」景色的非官方致敬。店名 KOHAN 湖畔マート、標誌、商品與入店旋律皆為原創虛構，與任何企業無關。地形與街景為藝術化比例，並非實測。

使用 [Three.js](https://threejs.org/)（MIT License）。
