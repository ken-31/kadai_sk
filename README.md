# 放課後ノート

高校生が勉強・進路・部活・学校生活の小さな疑問を匿名で投稿できる掲示板。要件は [requirements.md](requirements.md) を参照。

## ローカル実行

Python 3.11以降とNode.js 20以降が必要です。

```bash
python -m venv .venv
# Windows: .venv\Scripts\activate
# macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
npm ci
npm run build
python server.py
```

`http://localhost:8000` で画面とAPIを確認できます。React開発サーバーを使う場合は別端末で `npm run dev` を実行し、`http://localhost:5173` にアクセスします。ローカルでは `board.db` に投稿を保存します。

## Azure App Serviceへの公開

1. Azureでストレージアカウントと、Linux / Python 3.11以上のApp Serviceを作成する。
2. App Service の「環境変数」に `AZURE_STORAGE_CONNECTION_STRING`、`AZURE_TABLE_NAME=BoardPosts`、`SCM_DO_BUILD_DURING_DEPLOYMENT=true` を設定する。接続文字列はストレージアカウントから取得し、GitHubには登録しない。最後の設定はAzureでPython依存パッケージをインストールするために必要。
3. App Service のスタートアップコマンドを `gunicorn --bind=0.0.0.0:8000 server:app` に設定する。
4. HTTPS Onlyを有効にする。
5. App Service の発行プロファイルをダウンロードし、GitHubリポジトリの Actions secret `AZURE_WEBAPP_PUBLISH_PROFILE` に登録する。ファイル自体はコミットしない。
6. `main` にpushすると `.github/workflows/deploy.yml` がReactをビルドしてApp Service `kadaisk` へ公開する。Azure Portalが別のGitHub Actionsワークフローを追加した場合は、二重デプロイを避けるため削除する。
7. `/api/health` が `{"ok":true,"backend":"azure-table"}` を返し、投稿が再読み込み後も残ることを確認する。

公開先ではApp Serviceのファイル領域にあるSQLiteを使わないでください。再起動や再配置で投稿が失われるため、Table Storage接続設定が必須です。

## API

- `GET /api/health` 保存先の稼働確認
- `GET /api/posts` 新しい順の投稿一覧
- `POST /api/posts` 投稿作成。JSON: `category`, `name`, `title`, `body`

## 注意

この実装は授業提出向けの最小構成です。不特定多数に長期公開する前に、通報、管理者による削除、認証、スパム対策、運用者の監視を追加してください。
