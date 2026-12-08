# プロジェクト概要
ロリポップ向け静的ゲームコレクション。フレームワーク不要。
- index.html: ゲーム一覧
- tetris/, mc/, invader/, headon/, twinbee/: ゲーム固有の描画・ルール
- common/runtime.js: 固定時間ステップ、入力リセット、音声、保存、座標変換
- tests/: Node標準テスト
- deploy.js: FTPSアップロード（公開ファイルのみ）

## 開発
ゲームルール、既存URL、BGM、得点条件は維持。共通処理を重複実装しない。
固定60Hz相当のロジック更新と描画を分離し、入力キャンセル・非表示時の処理を検証。
既存localStorageキーを維持する。新規ゲームは一覧と公開許可リストを更新する。
Block Breaker (block/) と Bosconian (bosconian/) は現時点でソース未収録。公開環境の所在確認が必要。既存リンクとサーバー側ファイルは削除しない。

## 検証・公開
npm ci、npm test。ローカル確認は npx live-server。
PC・スマホで開始、再開始、死亡、復帰、得点、タッチ、画面回転、音声を検証する。
.env に FTP_HOST、FTP_USER、FTP_PASS、FTP_REMOTE_DIR（絶対パス）、FTP_MODE（implicit または explicit）を設定。
node deploy.js で証明書検証付きFTPSのみ使用。接続失敗時は設定を確認し、平文FTPを使用しない。
デプロイ前にバックアップ・リンク確認を実施し、本番確認後に完了とする。

## GitHub Actions
Game checks: NodeテストとPlaywrightのブラウザ起動テスト。Deploy to Lolipop: 手動実行専用。
本番環境のGitHub Actions Secretsに FTP_HOST / FTP_USER / FTP_PASS / FTP_REMOTE_DIR / FTP_MODE を登録。認証情報はコミットしない。FTPS対応ホスト名と絶対パスを確認する。
