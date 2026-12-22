# TrendScope · GitHub AI Trend Tracker

TrendScope turns weekly GitHub snapshots into an interactive archive. Explore AI projects alongside the other software that ranked highly in the same week. Open any cluster to inspect the projects behind its generated name.

[Open the live dashboard](https://my-sabil.github.io/ai-trend-tracker/) · [Archive analysis, July–December 2026](docs/archive-review.md) · [Mobile preview](docs/mobile.png) · [Dashboard source](dashboard/)

![TrendScope desktop dashboard](docs/overview.png)

## Explore locally

Run `python build_dashboard.py` from the repository root with Python 3.11 or later, then open `dashboard/index.html`. No API key, web server, package installation or live GitHub connection is needed to explore existing reports. The generated `dashboard/data.js` is ignored by Git.

- **Trend race** compares two to six topics on a shared line graph. Press **Play weeks** to watch the ranking change. Use the slider or click a week to inspect a crossover. Choose **Stars** or **Repos** and adjust playback from 0.5× to 4×. The line chart keeps a fixed scale throughout playback. Ranking bars show each topic relative to that week's leader.
- **Add topic** includes another predefined theme. **Track** adds a custom search to the graph. At six topics the next addition replaces the last entry. Remove a topic with × or restore the default lineup with **Reset**.
- Below the race, select a topic in the weekly comparison to inspect both weeks’ projects.
- **Track** matches every keyword you enter against a project's name, description excerpt and GitHub tags. For example, try `TikTok`. The Topics view uses [consistent keyword rules](dashboard/movement.js) and the GitHub tags view matches exact tags. Topics can overlap.
- **New**, **Returned** and **Gone** refer to first observations, returns after a gap and dropouts in the weekly sample. The three tag highlights show the largest change in each group. A project can leave the weekly sample while remaining active on GitHub.
- **Snapshot totals** has four selectable metrics. Switch the chart between six weeks, twelve weeks and all available weekly samples. Click a point to open its snapshot.
- **Clusters** shows the exported t-SNE map. Select a dot or ranked cluster to inspect its projects and primary languages.
- **Repositories** searches one report or the entire archive, including unclustered entries. Filter by language or cluster and sort by stars or creation date.
- **Reports** shows language shares, a generated weekly digest, topic momentum and links to every original export. Topic counts match terms in repository names and the first 300 characters of descriptions. Each heatmap row uses its own peak.

## Publish on GitHub Pages

1. In the repository, open **Settings → Pages** and select **GitHub Actions** as the source.
2. Push these changes to `master`. In **Actions → Publish trend dashboard**, check the deployment URL. You can also select **Run workflow** to publish manually.
3. The [Pages workflow](.github/workflows/dashboard.yml) rebuilds after successful weekly tracker runs and relevant changes to `master`. Only the static dashboard directory is uploaded. The weekly collection job requires the repository secret `OPENAI_API_KEY`. Publishing existing data does not.

## What the data measures

The weekly search ranks newly created repositories across GitHub by stars. AI topics emerge from clustering. Star changes compare different samples, so they cannot establish how many stars the same projects earned. The dashboard separates the initial year-to-date baseline, keeps all runs accessible and uses the last UTC run per day for weekly comparisons. Reports with missing primary languages show an Unknown segment.

## Features & Pipeline
The pipeline runs through a robust 7-step process orchestrated by `main.py`:

1. **Ingestion (`src/ingest.py`)**: Fetches newly created repositories ranked by stars using the GitHub Search API. Avoids brittle web scraping, automatically paginates, and pulls down READMEs, descriptions, and metadata.
2. **Embeddings (`src/embed.py`)**: Uses OpenAI's `text-embedding-3-small` model to generate high-quality vector embeddings of each repository's text. Requests are heavily batched for speed and to avoid API rate limits.
3. **Clustering (`src/cluster.py`)**: First reduces the dimensionality of the embeddings using **UMAP**, then groups the repositories into emergent categories using **HDBSCAN**. This allows us to discover natural clusters without needing to pre-define how many clusters exist, while smartly isolating noise.
4. **Trend Continuity (`src/match.py`)**: Solves the "cluster continuity problem" by using Jaccard similarity to match this week's clusters against historical data. Most weekly samples share few repository names, so the dashboard compares recurring topics independently of these matches.
5. **Semantic Labeling (`src/label.py`)**: Automatically assigns human-readable titles (e.g., "AI Agent Orchestration Frameworks" or "Local Inference Runtimes") to brand-new emergent clusters using `gpt-4o-mini`.
6. **Visualization (`src/tsne.py`)**: Projects the high-dimensional embeddings down to 2D using **t-SNE** and generates a clean, labeled scatter plot (`trends/clusters.png`) of the current AI landscape.
7. **Export (`src/export.py`)**: Compiles all the processed data, historical metrics, and coordinates into a pristine JSON payload (`trends/trend-[timestamp].json`), ready to be plugged into an interactive front-end dashboard.

## Setup & Usage

### Prerequisites
1. Clone the repository.
2. Install the required Python packages (e.g., in a `.venv`):
   ```bash
   pip install requests openai scikit-learn numpy matplotlib python-dotenv umap-learn
   ```
3. Create a `.env` file in the root directory with your API keys:
   ```env
   GITHUB_TOKEN=your_github_personal_access_token
   OPENAI_API_KEY=your_openai_api_key
   ```

### Running the Pipeline
Simply run the main orchestrator script:
```bash
python main.py
```

This will run all 7 steps sequentially, generate visual plots, track history in `clusters/history.jsonl`, and output the final dashboard payload into the `trends/` folder.

## Next research steps

- Revisit the same repository IDs after 7 and 28 days to measure actual star gains and retention.
- Compare cluster centroids across weeks and review candidate matches before assigning persistent topic identities.
- Audit unusually large clusters, missing language values and repeated repositories before interpreting spikes.
