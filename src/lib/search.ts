import { catalog, chapterUrl } from './content';
import papersData from '../../content/research/papers.json' with { type: 'json' };
import modelsDatasetsData from '../../content/research/models-datasets.json' with { type: 'json' };
export type SearchItem = {
  id: string;
  title: string;
  description: string;
  kind: string;
  url: string;
  terms: string;
};
export const normalize = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('pt-BR');
const bodies = import.meta.glob('../../content/chapters/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
});
const index: SearchItem[] = [
  {
    id: 'lab-neural',
    title: 'Neural Network Training Lab',
    description:
      'Treino real XOR com forward, backpropagation, gradientes e convergência.',
    kind: 'Laboratório',
    url: '/laboratorios/neural-network',
    terms: 'rede neural pesos vieses ativações SGD loss MSE treinamento',
  },
  {
    id: 'lab-attention',
    title: 'Attention Explorer',
    description:
      'Matrizes Q K V, produto escalar escalonado, softmax e máscara causal.',
    kind: 'Laboratório',
    url: '/laboratorios/attention',
    terms: 'atenção self-attention transformers tokens',
  },
  {
    id: 'lab-embeddings',
    title: 'Embedding Explorer',
    description:
      'Similaridade cosseno, ranking de documentos e projeção 2D manipulável.',
    kind: 'Laboratório',
    url: '/laboratorios/embeddings',
    terms: 'vetores embeddings busca recuperação RAG',
  },
  {
    id: 'review',
    title: 'Flashcards e revisão espaçada',
    description:
      'Cartões editoriais, acertos, erros, agenda e dados locais exportáveis.',
    kind: 'Estudo',
    url: '/flashcards',
    terms: 'memória revisão percurso estudo',
  },
  ...catalog.diagrams.map((d) => ({
    id: `atlas-${d.id}`,
    title: d.title,
    description: d.description,
    kind: 'Arquitetura',
    url: `/arquiteturas?diagrama=${d.id}`,
    terms: 'Atlas arquitetura fluxos código',
  })),
  ...catalog.chapters.map((c) => ({
    id: c.id,
    title: c.title,
    description: c.description,
    kind: 'Capítulo',
    url: chapterUrl(c.id),
    terms: [
      ...c.tags,
      ...c.concepts,
      bodies[`../../content/chapters/${c.id}.md`],
    ].join(' '),
  })),
  ...catalog.glossary.map((c) => ({
    id: c.id,
    title: c.title,
    description: c.definition,
    kind: 'Conceito',
    url: `/glossario#${c.id}`,
    terms: '',
  })),
  ...catalog.roadmaps.map((c) => ({
    id: c.id,
    title: c.title,
    description: c.description,
    kind: 'Trilha',
    url: `/trilhas?trilha=${c.id}`,
    terms: c.steps.map((s) => s.title).join(' '),
  })),
  ...catalog.projects.map((c) => ({
    id: c.id,
    title: c.title,
    description: c.description,
    kind: 'Projeto',
    url: `/projetos/${c.id}`,
    terms: 'Python código fonte FastAPI Ollama',
  })),
  ...catalog.resources.map((c) => ({
    id: c.id,
    title: c.title,
    description: c.description,
    kind: c.kind,
    url: `/recursos#${c.id}`,
    terms: c.category,
  })),
  ...papersData.map((p) => ({
    id: `paper-${p.id}`,
    title: p.title,
    description: `${p.originalTitle} — ${p.abstractPtBr}`,
    kind: 'Artigo Científico',
    url: '/pesquisa',
    terms: `${p.originalTitle} ${p.authors.map((a) => a.name).join(' ')} ${p.venue} ${p.keyFindings.join(' ')}`,
  })),
  ...modelsDatasetsData.models.map((m) => ({
    id: `model-${m.id}`,
    title: m.name,
    description: `${m.architecture} (${m.parameterCount}, ${m.organization})`,
    kind: 'Modelo',
    url: '/pesquisa',
    terms: `${m.organization} ${m.license} ${m.architecture} open weights`,
  })),
  {
    id: 'observatory-benchmarks',
    title: 'Observatório de IA: Benchmarks e Métricas',
    description:
      'Métricas analíticas verificáveis (MMLU-Pro, GSM8K, Arena ELO) e dados de serving vLLM/Ollama.',
    kind: 'Observatório',
    url: '/observatorio',
    terms:
      'observatório benchmark métricas throughput ttft vram latência serving',
  },
  ...catalog.chapters.flatMap((c) =>
    c.sources.map((s, i) => ({
      id: `${c.id}-${i}`,
      title: s.title,
      description: `Referência do capítulo ${c.title}`,
      kind: 'Referência',
      url: chapterUrl(c.id) + '#referencias',
      terms: c.tags.join(' '),
    })),
  ),
];
const normalizedIndex = index.map((item) => ({
  item,
  title: normalize(item.title),
  body: normalize(`${item.description} ${item.terms}`),
  full: normalize(`${item.title} ${item.description} ${item.terms}`),
}));

export function search(query: string): SearchItem[] {
  const words = [
    ...new Set(
      normalize(query.slice(0, 200)).trim().split(/\s+/).filter(Boolean),
    ),
  ].slice(0, 16);
  if (!words.length) return [];
  return normalizedIndex
    .filter(({ full }) => words.every((w) => full.includes(w)))
    .map(({ item, title, body }) => ({
      item,
      score: words.reduce(
        (s, w) => s + (title.includes(w) ? 3 : 0) + (body.includes(w) ? 1 : 0),
        0,
      ),
    }))
    .sort((a, b) => b.score - a.score)
    .map((r) => r.item);
}
