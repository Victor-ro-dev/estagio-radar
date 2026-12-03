# Contrato de Dados — Radar Diário de Estágios

Os arquivos `data/meta.json` e `data/jobs.json` alimentam o dashboard estático publicado no GitHub Pages (`https://victor-ro-dev.github.io/estagio-radar/`).

> **Privacidade:** Nunca gravar número de telefone pessoal ou dados sensíveis nesses arquivos públicos.

---

## `data/meta.json`

Objeto JSON com os metadados da última execução e histórico:

```json
{
  "last_updated": "2026-12-03T12:00:00-03:00",
  "timezone": "America/Sao_Paulo",
  "site_url": "https://victor-ro-dev.github.io/estagio-radar/",
  "candidate_name": "Victor Rodrigues de Oliveira",
  "total_open": 0,
  "new_today": 0,
  "high_match_count": 0,
  "avg_match": 0,
  "daily_summary": "Resumo executivo da execução de hoje.",
  "general_cv_tips": [
    "Dica prática e objetiva para o currículo hoje."
  ],
  "history": [
    {
      "date": "2026-12-03",
      "total_open": 12,
      "new_today": 5,
      "high_match": 4,
      "avg_match": 79
    }
  ]
}
```

- `history`: manter no máximo as últimas 30 execuções (uma entrada por dia `YYYY-MM-DD`; se rodar novamente no mesmo dia, atualizar a entrada do dia).
- `high_match_count`: quantidade de vagas com `match_score >= 80`.
- `avg_match`: média inteira arredondada de `match_score` das vagas em `jobs.json` (`0` se vazio).

---

## `data/jobs.json`

Array JSON ordenado por `match_score` decrescente e depois `is_new_today` (`true` primeiro).

```json
[
  {
    "id": "empresa-titulo-cidade-2026-12-03",
    "title": "Estágio em Engenharia de Software",
    "company": "Empresa X",
    "location": "São Paulo, SP",
    "modality": "Híbrido SP",
    "area": "Engenharia de Software",
    "url": "https://...",
    "source": "Gupy / LinkedIn / Greenhouse / etc.",
    "posted_at": "2026-12-02",
    "verified_at": "2026-12-03",
    "is_new_today": true,
    "match_score": 88,
    "summary": "Resumo curto da vaga e responsabilidades principais.",
    "matched_skills": ["Python", "FastAPI", "React", "SQL"],
    "missing_skills": ["Kubernetes"],
    "strengths": [
      "Experiência prática com FastAPI e Clean Architecture na Camim Coach."
    ],
    "gaps": [
      "Vaga menciona Kubernetes como diferencial; destacar Docker e Azure Container Apps."
    ],
    "cv_changes": {
      "summary_tweak": "Ajuste sugerido para o resumo do currículo.",
      "highlight_experiences": [
        "Camim Coach (FastAPI + React/Next.js)",
        "CreditOps AI (Docker + Azure)"
      ],
      "ats_keywords": ["REST APIs", "CI/CD", "TypeScript"],
      "bullet_suggestions": [
        "Bullet concreto pronto para adaptar no currículo."
      ]
    }
  }
]
```

### Valores permitidos para filtros
- **`modality`** (usar exatamente um destes valores):
  - `"Remoto"`
  - `"Híbrido SP"`
  - `"Campinas"`
  - `"Sorocaba"`
- **`area`** (usar exatamente um destes valores):
  - `"Engenharia de Software"`
  - `"IA / ML"`
  - `"Dados"`
  - `"Automação"`
  - `"TI / Tech"`
