# Global News Analyzer
 
## Description
 
Global News Analyzer lets you enter a keyword and compare how that topic is covered across different countries. It pulls articles from the World News API, scores each article's sentiment (positive, neutral, or negative), and displays the results through an interactive world map, a sentiment breakdown chart, a country frequency chart, and article cards.
 
Built for students, journalists, and researchers who want to understand how the same story is framed differently around the world.
 
## Target Browsers
 
Desktop only. Tested and supported on Google Chrome. Mobile browsers are not supported.
 
## Link to Developer Manual
 
See the [Developer Manual](#developer-manual) section below.
 
---
---
 
# Developer Manual
 
## Prerequisites
 
- Node.js v18+
- A [Supabase](https://supabase.com) account and project
- A [World News API](https://worldnewsapi.com) key
## Installation
 
1. Clone the repository:
```bash
git clone https://github.com/bappleto/globalpulse.git
cd globalpulse
```
 
2. Install backend dependencies:
```bash
cd server
npm install
```
 
## Database Setup
 
1. Log in to [supabase.com](https://supabase.com) and open your project
2. Click **SQL Editor** in the left sidebar
3. Click **New query**, paste the following, and click **Run**:
```sql
CREATE TABLE articles (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  keyword TEXT NOT NULL,
  country TEXT,
  title TEXT,
  url TEXT,
  source TEXT,
  published_at TIMESTAMPTZ,
  sentiment_score FLOAT,
  sentiment_label TEXT,
  fetched_at TIMESTAMPTZ DEFAULT now()
);
 
CREATE TABLE searches (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  keyword TEXT NOT NULL,
  searched_at TIMESTAMPTZ DEFAULT now(),
  result_count INT
);
 
CREATE INDEX idx_articles_keyword ON articles(keyword);
CREATE INDEX idx_searches_keyword ON searches(keyword);
```
 
## Environment Variables
 
Create a `.env` file inside the `server/` folder (use `server/.env.example` as a reference):
 
```
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=your-supabase-anon-key
WORLD_NEWS_API_KEY=your-worldnewsapi-key
PORT=3000
```
 
Never commit this file to version control. It is already listed in `.gitignore`.
 
## Running the Application
 
```bash
cd server
npm run dev
```
 
The server runs on `http://localhost:3000` and serves the frontend from the `client/` folder.
 
Open `http://localhost:3000` in your browser.
 
## Running Tests
 
```bash
cd server
npm test
```
 
Tests are written with Jest and Supertest and cover all three API endpoints.
 
---
 
## API Endpoints
 
### `GET /api/news`
Fetches articles from the World News API (external source).
 
**Query params:**
- `keyword` (required) — topic to search for
- `from` — start date in YYYY-MM-DD format
- `to` — end date in YYYY-MM-DD format
- `language` — language code, defaults to `en`
- `country` — comma-separated country codes (e.g. `us,gb,de`)
**Response:**
```json
{
  "keyword": "AI",
  "articles": [...],
  "totalResults": 42
}
```
 
---
 
### `POST /api/search`
Logs a search and caches article results to Supabase.
 
**Request body:**
```json
{
  "keyword": "AI",
  "resultCount": 42,
  "articles": [...]
}
```
 
**Response:**
```json
{
  "message": "Search logged and articles cached successfully",
  "searchId": "uuid",
  "articlesInserted": 42
}
```
 
---
 
### `GET /api/articles`
Reads cached articles from Supabase.
 
**Query params:**
- `keyword` (required)
- `country` — filter by country code
- `limit` — max articles to return, defaults to 50
**Response:**
```json
{
  "keyword": "AI",
  "articles": [...],
  "coverageByCountry": { "us": 12, "gb": 7 },
  "sentimentSummary": { "positive": 10, "neutral": 8, "negative": 6 }
}
```
 
---
 
### `GET /api/searches`
Returns the 10 most recent searches. Used by the home page.
 
**Response:**
```json
{
  "searches": [...]
}
```
 
---
 
## Known Bugs
 
- The free-tier World News API key is capped at 1,000 requests/day. The app shows a generic error message when this limit is hit and does not distinguish it from other errors.
- Sentiment scoring is English-only keyword matching. Articles in other languages will return unreliable sentiment scores.
- Cached articles are never invalidated. If a keyword was searched before, the cached results are always returned even if they are outdated.
- The POST `/api/search` endpoint has no authentication. Anyone with the API URL can write to the database.
- Map markers only appear for the ~25 country codes hardcoded in the frontend. Articles from other countries are counted in charts but do not appear on the map.
## Roadmap
 
- Add a cache TTL so articles older than 24 hours trigger a fresh API call
- Integrate a multilingual sentiment model for non-English articles
- Add Supabase Auth to protect the write endpoint
- Expand the map to support all country codes returned by the API
- Add a responsive mobile layout
- Set up a Vercel Cron Job for daily automated data snapshots
- Support side-by-side keyword comparison
