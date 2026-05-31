# Neural Detective

A full-stack RAG-powered knowledge graph investigation tool. Users upload files, the AI extracts entities and relationships, builds a knowledge graph, and lets them investigate connections visually.

Built with FastAPI, Groq (Llama-3.3-70b-versatile), NetworkX, ChromaDB, React 18, Three.js, and Tailwind CSS.

## 🌟 Features
- **File Ingestion:** Supports PDF, Code (.py, .js, .ts), CSV, TXT, MD via LangChain loaders.
- **Entity Extraction:** Uses Groq's fast LLM API with strict JSON mode to build graphs.
- **RAG Chat:** Chat with the graph! Answers are backed by retrieved document chunks and highlighted in the graph.
- **3D Visualization:** Fully interactive Three.js force-directed graph with glowing nodes, particle background, and post-processing bloom.
- **Path Finding:** Automatically calculates the shortest path between any two nodes.
- **Anomaly Detection:** Flags nodes with unusually high connectivity (centrality > 2 standard deviations).

---

## 🛠️ Local Setup

### 1. Prerequisites
- Python 3.10+
- Node.js 18+

### 2. Get a Free Groq API Key
1. Go to [console.groq.com](https://console.groq.com)
2. Create an account (free)
3. Navigate to API Keys and generate a new key

### 3. Backend Setup
```bash
cd backend
python -m venv venv
# Windows: venv\Scripts\activate | Mac/Linux: source venv/bin/activate

pip install -r requirements.txt

# Create .env file
echo "GROQ_API_KEY=your_key_here" > .env

# Run server
uvicorn main:app --reload
```
Backend will be running at `http://localhost:8000`

### 4. Frontend Setup
```bash
cd frontend
npm install

# Create .env file (if backend is not on port 8000)
echo "VITE_API_URL=http://localhost:8000" > .env

# Run dev server
npm run dev
```
Frontend will be running at `http://localhost:5173`

---

## 🚀 Deployment

### Backend (Render Free Tier)
1. Push repo to GitHub.
2. Go to [Render](https://render.com) > New Web Service.
3. Connect repo.
4. Render will automatically detect the `render.yaml` file and configure the service (Python, `uvicorn main:app`).
5. **Important:** Add `GROQ_API_KEY` in the Render Environment Variables settings.

### Frontend (Vercel)
1. Go to [Vercel](https://vercel.com) > Add New Project.
2. Connect repo.
3. Framework Preset: Vite
4. Build Command: `npm run build`
5. Output Directory: `dist`
6. Add Environment Variable: `VITE_API_URL = <your_render_backend_url>`
7. Deploy! The included `vercel.json` ensures React Router SPA routing works correctly.

---

## 🛑 Limitations (Free Tier Architecture)
- **In-Memory Storage:** This app uses `dict` for NetworkX and in-memory `ChromaDB`. If the backend server restarts, uploaded sessions are cleared. This is designed for rapid portfolio demonstrations. For production, swap ChromaDB to persistent mode and NetworkX to Neo4j.
- **File Size:** Large PDFs may hit Groq rate limits due to chunking. Keep test files under 15 pages.
