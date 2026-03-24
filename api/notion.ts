
// Vercel Serverless Function: api/notion.ts

export default async function handler(req: any, res: any) {
  const { NOTION_API_KEY, NOTION_DATABASE_ID } = process.env;

  if (!NOTION_API_KEY || !NOTION_DATABASE_ID) {
    return res.status(500).json({ 
      error: "伺服器環境變數未設定 (NOTION_API_KEY 或 NOTION_DATABASE_ID 缺失)",
      code: "MISSING_ENV"
    });
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: "Method Not Allowed" });
  }

  try {
    const { action, properties, pageId } = req.body;

    // 1. 建立紀錄
    if (action === 'create') {
      const response = await fetch('https://api.notion.com/v1/pages', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${NOTION_API_KEY}`,
          'Content-Type': 'application/json',
          'Notion-Version': '2022-06-28'
        },
        body: JSON.stringify({
          parent: { database_id: NOTION_DATABASE_ID },
          properties: properties
        })
      });

      const data = await response.json();
      if (!response.ok) return res.status(response.status).json(data);
      return res.status(200).json(data);
    } 
    
    // 2. 查詢紀錄
    else if (action === 'query') {
      const response = await fetch(`https://api.notion.com/v1/databases/${NOTION_DATABASE_ID}/query`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${NOTION_API_KEY}`,
          'Content-Type': 'application/json',
          'Notion-Version': '2022-06-28'
        },
        body: JSON.stringify({
          sorts: [{ property: '時間', direction: 'descending' }]
        })
      });

      const data = await response.json();
      if (!response.ok) return res.status(response.status).json(data);
      return res.status(200).json(data);
    }

    // 3. 刪除紀錄 (封存頁面)
    else if (action === 'delete') {
      if (!pageId) return res.status(400).json({ error: "缺少 pageId" });
      
      const response = await fetch(`https://api.notion.com/v1/pages/${pageId}`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${NOTION_API_KEY}`,
          'Content-Type': 'application/json',
          'Notion-Version': '2022-06-28'
        },
        body: JSON.stringify({ archived: true })
      });

      const data = await response.json();
      if (!response.ok) return res.status(response.status).json(data);
      return res.status(200).json({ success: true });
    }

    return res.status(400).json({ error: "Invalid Action" });

  } catch (err: any) {
    console.error('Server Internal Error:', err);
    return res.status(500).json({ error: "伺服器發生非預期錯誤: " + err.message });
  }
}
