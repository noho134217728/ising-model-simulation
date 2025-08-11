const express = require('express');
const path = require('path');
const app = express();
// Renderが提供するポート番号、なければローカル用の3000を使う
const PORT = process.env.PORT || 3000;

// 'public' ディレクトリを静的ファイル配信用に設定
app.use(express.static(path.join(__dirname, 'public')));

app.listen(PORT, () => {
  // ログの表示を少し変更
  console.log(`Server is running on port ${PORT}`);
});