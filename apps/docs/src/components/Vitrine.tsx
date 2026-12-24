import { useState } from 'react';
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  CardTitle,
  Field,
  SegmentedControl,
  Select,
  Stat,
  StatGrid,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
  type BadgeTone,
} from '@efds-ui/react';
import { AreaChart, Sparkline } from '@efds-ui/charts/react';

/*
 * Vitrine da Introdução: um mini painel fictício montado só com componentes do efDS.ui. O seletor
 * de tema, modo e densidade aplica os três atributos no ELEMENTO da vitrine (o modo vai junto
 * porque a vitrine o escolhe à parte do site); o site e o localStorage não mudam. O estado inicial é fixo
 * (azul, claro, confortável), então o HTML pré-renderizado e o hidratado são idênticos.
 */

const THEMES = [
  { value: 'blue', label: 'Azul' },
  { value: 'green', label: 'Verde' },
  { value: 'purple', label: 'Roxo' },
  { value: 'orange', label: 'Laranja' },
  { value: 'neutral', label: 'Neutro' },
] as const;

const MODES = [
  { value: 'light', label: 'Claro' },
  { value: 'dark', label: 'Escuro' },
] as const;

const DENSITIES = [
  { value: 'compact', label: 'Compacta' },
  { value: 'comfortable', label: 'Padrão' },
  { value: 'spacious', label: 'Ampla' },
] as const;

type Period = '7d' | '30d' | '12m';

const PERIODS = [
  { value: '7d', label: '7 dias' },
  { value: '30d', label: '30 dias' },
  { value: '12m', label: '12 meses' },
] as const;

const REVENUE: Record<Period, { categories: string[]; values: number[] }> = {
  '7d': {
    categories: ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'],
    values: [12, 15, 14, 18, 21, 16, 11],
  },
  '30d': {
    categories: ['Sem 1', 'Sem 2', 'Sem 3', 'Sem 4'],
    values: [64, 72, 69, 85],
  },
  '12m': {
    categories: [
      'Jan',
      'Fev',
      'Mar',
      'Abr',
      'Mai',
      'Jun',
      'Jul',
      'Ago',
      'Set',
      'Out',
      'Nov',
      'Dez',
    ],
    values: [210, 232, 228, 251, 262, 249, 270, 288, 281, 304, 316, 332],
  },
};

const ORDERS: { code: string; customer: string; total: string; status: string; tone: BadgeTone }[] =
  [
    {
      code: 'PED-0412',
      customer: 'Atelier Exemplo',
      total: 'R$ 1.280,50',
      status: 'Pago',
      tone: 'success',
    },
    {
      code: 'PED-0413',
      customer: 'Comércio Modelo',
      total: 'R$ 459,00',
      status: 'Pendente',
      tone: 'warning',
    },
    {
      code: 'PED-0414',
      customer: 'Oficina Fictícia',
      total: 'R$ 8.920,90',
      status: 'Em análise',
      tone: 'info',
    },
    {
      code: 'PED-0415',
      customer: 'Estúdio Demonstração',
      total: 'R$ 312,00',
      status: 'Atrasado',
      tone: 'danger',
    },
  ];

const DAYS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];

const label = (list: readonly { value: string; label: string }[], value: string) =>
  list.find((item) => item.value === value)?.label ?? value;

export function Vitrine() {
  const [theme, setTheme] = useState<string>('blue');
  const [mode, setMode] = useState<string>('light');
  const [density, setDensity] = useState<string>('comfortable');
  const [period, setPeriod] = useState<Period>('12m');
  const [announcement, setAnnouncement] = useState('');

  const announce = (next: { theme: string; mode: string; density: string }) =>
    setAnnouncement(
      `Vitrine: tema ${label(THEMES, next.theme).toLowerCase()}, modo ${label(MODES, next.mode).toLowerCase()}, densidade ${label(DENSITIES, next.density).toLowerCase()}.`,
    );

  const revenue = REVENUE[period];

  return (
    <div className="docs-vitrine">
      <div className="docs-vitrine-controls" role="group" aria-label="Aparência da vitrine">
        <Field label="Tema">
          <Select
            size="sm"
            value={theme}
            onChange={(event) => {
              setTheme(event.target.value);
              announce({ theme: event.target.value, mode, density });
            }}
          >
            {THEMES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </Select>
        </Field>
        <SegmentedControl
          size="sm"
          legend="Modo"
          options={MODES}
          value={mode}
          onValueChange={(value) => {
            setMode(value);
            announce({ theme, mode: value, density });
          }}
        />
        <SegmentedControl
          size="sm"
          legend="Densidade"
          options={DENSITIES}
          value={density}
          onValueChange={(value) => {
            setDensity(value);
            announce({ theme, mode, density: value });
          }}
        />
      </div>
      <p className="eds-visually-hidden" role="status">
        {announcement}
      </p>

      <div
        className="docs-vitrine-surface"
        data-theme={theme}
        data-mode={mode}
        data-density={density}
      >
        <div className="docs-vitrine-head">
          <p className="eds-text-h4">Visão geral</p>
          <SegmentedControl
            size="sm"
            legend="Período"
            hideLegend
            options={PERIODS}
            value={period}
            onValueChange={(value) => setPeriod(value as Period)}
          />
        </div>

        <StatGrid>
          <Stat
            label="Pedidos na semana"
            value="1.284"
            delta="12,4%"
            trend="up"
            tone="success"
            chart={
              <Sparkline
                title="Pedidos por dia"
                name="Pedidos"
                categories={DAYS}
                values={[160, 182, 175, 210, 238, 196, 123]}
              />
            }
          />
          <Stat
            label="Tempo de resposta"
            value="4,2 h"
            delta="0,7 h"
            trend="down"
            tone="success"
            chart={
              <Sparkline
                title="Tempo de resposta por dia"
                name="Horas"
                categories={DAYS}
                values={[5.8, 5.1, 4.9, 4.6, 4.4, 4.3, 4.2]}
                format={{ minimumFractionDigits: 1, maximumFractionDigits: 1 }}
              />
            }
          />
        </StatGrid>

        <Card>
          <CardHeader>
            <CardTitle level={3}>Receita</CardTitle>
          </CardHeader>
          <CardBody>
            <AreaChart
              title="Receita no período"
              description="Em milhares de reais (dados fictícios)."
              categories={revenue.categories}
              series={[{ name: 'Receita', values: revenue.values }]}
              height={160}
              table="hidden"
            />
          </CardBody>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle level={3}>Pedidos recentes</CardTitle>
          </CardHeader>
          <CardBody>
            <Table caption="Pedidos recentes (dados fictícios)">
              <TableHead>
                <TableRow>
                  <TableHeaderCell>Pedido</TableHeaderCell>
                  <TableHeaderCell>Cliente</TableHeaderCell>
                  <TableHeaderCell numeric>Total</TableHeaderCell>
                  <TableHeaderCell>Situação</TableHeaderCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {ORDERS.map((order) => (
                  <TableRow key={order.code}>
                    <TableCell>{order.code}</TableCell>
                    <TableCell>{order.customer}</TableCell>
                    <TableCell numeric>{order.total}</TableCell>
                    <TableCell>
                      <Badge tone={order.tone}>{order.status}</Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardBody>
        </Card>

        <div className="docs-vitrine-actions">
          <Button size="sm" variant="secondary">
            Exportar
          </Button>
          <Button size="sm">Novo pedido</Button>
        </div>
      </div>
    </div>
  );
}
