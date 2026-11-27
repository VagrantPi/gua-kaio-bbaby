# 內容檔格式

直接編輯同資料夾的 JSON 檔即可。**以下為範例，請勿原樣放進 JSON。**

## diary.json（日記）

```json
{ "date": "2026-01-15", "catIds": ["guagua", "gaogao"], "photo": "檔名.jpg", "text": "今天的故事" }
```

- `date`：YYYY-MM-DD
- `catIds`：`guagua`、`gaogao` 其中一或兩個
- `photo`：選填，必須是 `assets/` 內存在的檔名
- `text`：必填

## milestones.json（里程碑）

```json
{ "date": "2026-01-15", "catId": "gaogao", "title": "第一次回家", "emoji": "🏠" }
```
