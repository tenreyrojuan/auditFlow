export type PowerBiViewId = 'monthly' | 'severity' | 'bankflow';

export interface ExecutiveKpi {
  readonly id: string;
  readonly label: string;
  readonly value: string;
  readonly trendLabel: string;
  readonly trendDirection: 'up' | 'down' | 'neutral';
  readonly trendTone: 'positive' | 'neutral';
  readonly valueTone: 'default' | 'danger';
}

export interface MonthlyComparisonPoint {
  readonly monthShort: string;
  readonly monthFull: string;
  readonly bankValue: number;
  readonly ledgerValue: number;
  readonly bankFormatted: string;
  readonly ledgerFormatted: string;
  readonly coverageFormatted: string;
  readonly varianceFormatted: string;
}

export interface SeverityMetricItem {
  readonly id: 'critical' | 'medium' | 'resolved';
  readonly label: string;
  readonly count: number;
  readonly shareFormatted: string;
  readonly barPercent: number;
}

export interface PowerBiViewDataset {
  readonly id: PowerBiViewId;
  readonly tabLabel: string;
  readonly chartTitle: string;
  readonly chartSubtitle: string;
  readonly chartMaxScale: number;
  readonly yAxisTicks: readonly { readonly value: number; readonly label: string }[];
  readonly kpis: readonly [ExecutiveKpi, ExecutiveKpi, ExecutiveKpi];
  readonly monthlySeries: readonly MonthlyComparisonPoint[];
  readonly severityTotalLabel: string;
  readonly severityBreakdown: readonly [
    SeverityMetricItem,
    SeverityMetricItem,
    SeverityMetricItem,
  ];
}

export interface LandingPillar {
  readonly id: 'duplicates' | 'accuracy' | 'traceability';
  readonly title: string;
  readonly description: string;
}

export interface HeroTrustItem {
  readonly id: 'powerbi' | 'audit' | 'roles';
  readonly label: string;
}

export const POWER_BI_AUTO_ROTATE_MS = 4000;

export const POWER_BI_VIEW_ORDER: readonly PowerBiViewId[] = [
  'monthly',
  'severity',
  'bankflow',
];

export const POWER_BI_VIEWS: Readonly<Record<PowerBiViewId, PowerBiViewDataset>> = {
  monthly: {
    id: 'monthly',
    tabLabel: 'Cierre Mensual',
    chartTitle: 'Extracto Bancario vs. Libro Contable',
    chartSubtitle: 'Evolución mensual consolidada (ARS millones)',
    chartMaxScale: 30,
    yAxisTicks: [
      { value: 0, label: '$ 0' },
      { value: 10, label: '$ 10M' },
      { value: 20, label: '$ 20M' },
      { value: 30, label: '$ 30M' },
    ],
    kpis: [
      {
        id: 'rate',
        label: 'Tasa de conciliación',
        value: '98,6%',
        trendLabel: '+1,4 pp',
        trendDirection: 'up',
        trendTone: 'positive',
        valueTone: 'default',
      },
      {
        id: 'volume',
        label: 'Volumen auditado',
        value: '$ 142,8M',
        trendLabel: '+8,2% vs. ant.',
        trendDirection: 'up',
        trendTone: 'neutral',
        valueTone: 'default',
      },
      {
        id: 'critical',
        label: 'Desvíos críticos',
        value: '3',
        trendLabel: '-4 vs. mes ant.',
        trendDirection: 'down',
        trendTone: 'positive',
        valueTone: 'danger',
      },
    ],
    monthlySeries: [
      {
        monthShort: 'Oct',
        monthFull: 'Octubre',
        bankValue: 21.2,
        ledgerValue: 20.6,
        bankFormatted: '$ 21,2M',
        ledgerFormatted: '$ 20,6M',
        coverageFormatted: '97,2%',
        varianceFormatted: '$ 0,6M',
      },
      {
        monthShort: 'Nov',
        monthFull: 'Noviembre',
        bankValue: 22.8,
        ledgerValue: 22.3,
        bankFormatted: '$ 22,8M',
        ledgerFormatted: '$ 22,3M',
        coverageFormatted: '97,8%',
        varianceFormatted: '$ 0,5M',
      },
      {
        monthShort: 'Dic',
        monthFull: 'Diciembre',
        bankValue: 25.4,
        ledgerValue: 24.9,
        bankFormatted: '$ 25,4M',
        ledgerFormatted: '$ 24,9M',
        coverageFormatted: '98,0%',
        varianceFormatted: '$ 0,5M',
      },
      {
        monthShort: 'Ene',
        monthFull: 'Enero',
        bankValue: 23.1,
        ledgerValue: 22.7,
        bankFormatted: '$ 23,1M',
        ledgerFormatted: '$ 22,7M',
        coverageFormatted: '98,3%',
        varianceFormatted: '$ 0,4M',
      },
      {
        monthShort: 'Feb',
        monthFull: 'Febrero',
        bankValue: 24.6,
        ledgerValue: 24.2,
        bankFormatted: '$ 24,6M',
        ledgerFormatted: '$ 24,2M',
        coverageFormatted: '98,4%',
        varianceFormatted: '$ 0,4M',
      },
      {
        monthShort: 'Mar',
        monthFull: 'Marzo',
        bankValue: 25.7,
        ledgerValue: 25.4,
        bankFormatted: '$ 25,7M',
        ledgerFormatted: '$ 25,4M',
        coverageFormatted: '98,8%',
        varianceFormatted: '$ 0,3M',
      },
    ],
    severityTotalLabel: '148 hallazgos gestionados',
    severityBreakdown: [
      { id: 'critical', label: 'Crítico', count: 3, shareFormatted: '2,0%', barPercent: 7 },
      { id: 'medium', label: 'Medio', count: 14, shareFormatted: '9,5%', barPercent: 18 },
      { id: 'resolved', label: 'Resuelto', count: 131, shareFormatted: '88,5%', barPercent: 88.5 },
    ],
  },
  severity: {
    id: 'severity',
    tabLabel: 'Desvíos por Severidad',
    chartTitle: 'Extracto Bancario vs. Libro Contable',
    chartSubtitle: 'Cuentas con seguimiento de desvíos (ARS millones)',
    chartMaxScale: 30,
    yAxisTicks: [
      { value: 0, label: '$ 0' },
      { value: 10, label: '$ 10M' },
      { value: 20, label: '$ 20M' },
      { value: 30, label: '$ 30M' },
    ],
    kpis: [
      {
        id: 'rate',
        label: 'Tasa de resolución',
        value: '94,2%',
        trendLabel: '+3,1 pp',
        trendDirection: 'up',
        trendTone: 'positive',
        valueTone: 'default',
      },
      {
        id: 'volume',
        label: 'Importe observado',
        value: '$ 4,6M',
        trendLabel: '-18,5% vs. ant.',
        trendDirection: 'down',
        trendTone: 'positive',
        valueTone: 'default',
      },
      {
        id: 'critical',
        label: 'Desvíos críticos',
        value: '2',
        trendLabel: '-5 vs. mes ant.',
        trendDirection: 'down',
        trendTone: 'positive',
        valueTone: 'danger',
      },
    ],
    monthlySeries: [
      {
        monthShort: 'Oct',
        monthFull: 'Octubre',
        bankValue: 16.4,
        ledgerValue: 14.9,
        bankFormatted: '$ 16,4M',
        ledgerFormatted: '$ 14,9M',
        coverageFormatted: '90,9%',
        varianceFormatted: '$ 1,5M',
      },
      {
        monthShort: 'Nov',
        monthFull: 'Noviembre',
        bankValue: 18.2,
        ledgerValue: 16.9,
        bankFormatted: '$ 18,2M',
        ledgerFormatted: '$ 16,9M',
        coverageFormatted: '92,9%',
        varianceFormatted: '$ 1,3M',
      },
      {
        monthShort: 'Dic',
        monthFull: 'Diciembre',
        bankValue: 21.8,
        ledgerValue: 20.6,
        bankFormatted: '$ 21,8M',
        ledgerFormatted: '$ 20,6M',
        coverageFormatted: '94,5%',
        varianceFormatted: '$ 1,2M',
      },
      {
        monthShort: 'Ene',
        monthFull: 'Enero',
        bankValue: 19.4,
        ledgerValue: 18.5,
        bankFormatted: '$ 19,4M',
        ledgerFormatted: '$ 18,5M',
        coverageFormatted: '95,4%',
        varianceFormatted: '$ 0,9M',
      },
      {
        monthShort: 'Feb',
        monthFull: 'Febrero',
        bankValue: 20.9,
        ledgerValue: 20.1,
        bankFormatted: '$ 20,9M',
        ledgerFormatted: '$ 20,1M',
        coverageFormatted: '96,2%',
        varianceFormatted: '$ 0,8M',
      },
      {
        monthShort: 'Mar',
        monthFull: 'Marzo',
        bankValue: 22.5,
        ledgerValue: 21.9,
        bankFormatted: '$ 22,5M',
        ledgerFormatted: '$ 21,9M',
        coverageFormatted: '97,3%',
        varianceFormatted: '$ 0,6M',
      },
    ],
    severityTotalLabel: '162 hallazgos gestionados',
    severityBreakdown: [
      { id: 'critical', label: 'Crítico', count: 2, shareFormatted: '1,2%', barPercent: 5 },
      { id: 'medium', label: 'Medio', count: 11, shareFormatted: '6,8%', barPercent: 14 },
      { id: 'resolved', label: 'Resuelto', count: 149, shareFormatted: '92,0%', barPercent: 92 },
    ],
  },
  bankflow: {
    id: 'bankflow',
    tabLabel: 'Flujo Bancario',
    chartTitle: 'Extracto Bancario vs. Libro Contable',
    chartSubtitle: 'Flujo de tesorería en 6 entidades (ARS millones)',
    chartMaxScale: 32,
    yAxisTicks: [
      { value: 0, label: '$ 0' },
      { value: 10, label: '$ 10M' },
      { value: 20, label: '$ 20M' },
      { value: 30, label: '$ 30M' },
    ],
    kpis: [
      {
        id: 'rate',
        label: 'Tasa de conciliación',
        value: '99,1%',
        trendLabel: '+1,8 pp',
        trendDirection: 'up',
        trendTone: 'positive',
        valueTone: 'default',
      },
      {
        id: 'volume',
        label: 'Volumen auditado',
        value: '$ 168,4M',
        trendLabel: '+11,4% vs. ant.',
        trendDirection: 'up',
        trendTone: 'neutral',
        valueTone: 'default',
      },
      {
        id: 'critical',
        label: 'Desvíos críticos',
        value: '1',
        trendLabel: '-3 vs. mes ant.',
        trendDirection: 'down',
        trendTone: 'positive',
        valueTone: 'danger',
      },
    ],
    monthlySeries: [
      {
        monthShort: 'Oct',
        monthFull: 'Octubre',
        bankValue: 24.8,
        ledgerValue: 24.4,
        bankFormatted: '$ 24,8M',
        ledgerFormatted: '$ 24,4M',
        coverageFormatted: '98,4%',
        varianceFormatted: '$ 0,4M',
      },
      {
        monthShort: 'Nov',
        monthFull: 'Noviembre',
        bankValue: 26.5,
        ledgerValue: 26.1,
        bankFormatted: '$ 26,5M',
        ledgerFormatted: '$ 26,1M',
        coverageFormatted: '98,5%',
        varianceFormatted: '$ 0,4M',
      },
      {
        monthShort: 'Dic',
        monthFull: 'Diciembre',
        bankValue: 30.2,
        ledgerValue: 29.9,
        bankFormatted: '$ 30,2M',
        ledgerFormatted: '$ 29,9M',
        coverageFormatted: '99,0%',
        varianceFormatted: '$ 0,3M',
      },
      {
        monthShort: 'Ene',
        monthFull: 'Enero',
        bankValue: 27.4,
        ledgerValue: 27.1,
        bankFormatted: '$ 27,4M',
        ledgerFormatted: '$ 27,1M',
        coverageFormatted: '98,9%',
        varianceFormatted: '$ 0,3M',
      },
      {
        monthShort: 'Feb',
        monthFull: 'Febrero',
        bankValue: 28.9,
        ledgerValue: 28.7,
        bankFormatted: '$ 28,9M',
        ledgerFormatted: '$ 28,7M',
        coverageFormatted: '99,3%',
        varianceFormatted: '$ 0,2M',
      },
      {
        monthShort: 'Mar',
        monthFull: 'Marzo',
        bankValue: 30.6,
        ledgerValue: 30.4,
        bankFormatted: '$ 30,6M',
        ledgerFormatted: '$ 30,4M',
        coverageFormatted: '99,3%',
        varianceFormatted: '$ 0,2M',
      },
    ],
    severityTotalLabel: '124 hallazgos gestionados',
    severityBreakdown: [
      { id: 'critical', label: 'Crítico', count: 1, shareFormatted: '0,8%', barPercent: 4 },
      { id: 'medium', label: 'Medio', count: 7, shareFormatted: '5,6%', barPercent: 12 },
      { id: 'resolved', label: 'Resuelto', count: 116, shareFormatted: '93,6%', barPercent: 93.6 },
    ],
  },
};

export const HERO_TRUST_ITEMS: readonly HeroTrustItem[] = [
  { id: 'powerbi', label: 'Integración nativa Power BI' },
  { id: 'audit', label: 'Auditoría inmutable' },
  { id: 'roles', label: 'Control por roles' },
];

export const LANDING_PILLARS: readonly LandingPillar[] = [
  {
    id: 'duplicates',
    title: 'Control de duplicados',
    description:
      'Importación controlada de comprobantes y extractos sin reprocesos ni registros duplicados.',
  },
  {
    id: 'accuracy',
    title: 'Exactitud contable',
    description:
      'Conciliación exacta de importes y clasificación automática de desvíos por severidad.',
  },
  {
    id: 'traceability',
    title: 'Trazabilidad inmutable',
    description:
      'Registro de auditoría completo por usuario y rol, preparado para integración con Power BI.',
  },
];
