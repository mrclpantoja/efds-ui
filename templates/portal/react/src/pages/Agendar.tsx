import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Breadcrumb,
  BreadcrumbItem,
  Button,
  Card,
  CardBody,
  Container,
  CopyButton,
  DatePicker,
  DescriptionList,
  ErrorSummary,
  Field,
  Fieldset,
  Grid,
  GridItem,
  IconDisc,
  Input,
  OptionCard,
  OptionCardGroup,
  Page,
  PageBody,
  PageHeader,
  Select,
  Stack,
  useFormValidation,
} from '@efds-ui/react';
import {
  afternoonSlots,
  categories,
  freeSlots,
  fromIso,
  holidays,
  isFullDay,
  morningSlots,
  services,
  toIso,
  units,
} from '../data';
import { usePageTitle } from '../components/usePageTitle';
import { href } from '../router';

interface Booking {
  protocol: string;
  unit: string;
  address: string;
  date: string;
  time: string;
  subject: string;
  name: string;
  cpf: string;
  email: string;
}

const glyph = (path: string) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
    focusable="false"
    aria-hidden="true"
  >
    <path d={path} />
  </svg>
);

const text = (data: FormData, name: string) => {
  const value = data.get(name);
  return typeof value === 'string' ? value : '';
};

const fullDate = (iso: string) =>
  new Intl.DateTimeFormat('pt-BR', { dateStyle: 'full' }).format(fromIso(iso));

/** O comprovante não repete o CPF inteiro. */
const hideCpf = (cpf: string) =>
  cpf.length === 14 ? `${cpf.slice(0, 3)}.***.***-${cpf.slice(-2)}` : cpf;

function newBookingNumber(): string {
  return `AG-2026-${String(Math.floor(Math.random() * 1_000_000)).padStart(6, '0')}`;
}

interface SlotsProps {
  label: string;
  slots: string[];
  value: string;
  onChange: (value: string) => void;
}

/** Horários livres de um turno: rádios nativos na faixa do SegmentedControl (a validação é do formulário). */
function Slots({ label, slots, value, onChange }: SlotsProps) {
  if (slots.length === 0) {
    return <p className="eds-text-small portal-muted">{label}: sem horários livres neste dia.</p>;
  }
  return (
    <div className="eds-segmented eds-segmented-fill" role="group" aria-label={label}>
      {slots.map((slot) => (
        <label key={slot}>
          <input
            type="radio"
            name="horario"
            value={slot}
            required
            checked={value === slot}
            onChange={() => onChange(slot)}
            data-eds-error-message="Escolha um dos horários livres."
          />
          {slot}
        </label>
      ))}
    </div>
  );
}

export function Agendar() {
  usePageTitle('Agendar atendimento');
  const [unit, setUnit] = useState('');
  const [date, setDate] = useState<string | null>(null);
  const [time, setTime] = useState('');
  const [sending, setSending] = useState(false);
  const [booking, setBooking] = useState<Booking | null>(null);
  const sendingRef = useRef(false);
  const confirmationTitle = useRef<HTMLSpanElement>(null);

  // Do dia seguinte a 45 dias à frente.
  const { min, max } = useMemo(() => {
    const first = new Date();
    first.setDate(first.getDate() + 1);
    const last = new Date(first);
    last.setDate(last.getDate() + 45);
    return { min: toIso(first), max: toIso(last) };
  }, []);

  const { formProps, errorOf, summaryProps } = useFormValidation({
    onSubmit: (event) => {
      event.preventDefault();
      if (sendingRef.current) return;
      const data = new FormData(event.currentTarget);
      const chosen = units.find((u) => u.id === unit);
      sendingRef.current = true;
      setSending(true);
      // O "servidor" é fictício (900 ms); nada sai do navegador. Num sistema real, troque pelo seu fetch.
      window.setTimeout(() => {
        sendingRef.current = false;
        setSending(false);
        setBooking({
          protocol: newBookingNumber(),
          unit: chosen?.name ?? '',
          address: chosen?.address ?? '',
          date: date ?? '',
          time,
          subject: services.find((s) => s.slug === text(data, 'assunto'))?.name ?? '',
          name: text(data, 'nome'),
          cpf: text(data, 'cpf'),
          email: text(data, 'email'),
        });
      }, 900);
    },
  });

  useEffect(() => {
    if (booking) {
      confirmationTitle.current?.focus();
      window.scrollTo(0, 0);
    }
  }, [booking]);

  const morning = date && unit ? freeSlots(date, unit, morningSlots) : [];
  const afternoon = date && unit ? freeSlots(date, unit, afternoonSlots) : [];
  const slotError = errorOf('horario');

  // Os horários livres dependem da unidade e do dia: a escolha anterior deixa de valer.
  const changeUnit = (next: string) => {
    setUnit(next);
    setTime('');
  };
  const changeDate = (iso: string | null) => {
    setDate(iso);
    setTime('');
  };

  const reset = () => {
    setBooking(null);
    setUnit('');
    setDate(null);
    setTime('');
  };

  return (
    <Container size="md">
      <Page>
        <PageHeader
          title="Agendar atendimento"
          description="Escolha a unidade, o dia e o horário do atendimento presencial. Ao final, você recebe um comprovante."
          breadcrumb={
            <Breadcrumb>
              <BreadcrumbItem href={href.home}>Início</BreadcrumbItem>
              <BreadcrumbItem current>Agendar atendimento</BreadcrumbItem>
            </Breadcrumb>
          }
        />
        <PageBody>
          <Stack gap={5}>
            {booking ? (
              <Stack as="section" gap={4} aria-labelledby="agendamento-t">
                <Alert
                  tone="success"
                  title={
                    <span id="agendamento-t" tabIndex={-1} ref={confirmationTitle}>
                      Atendimento agendado
                    </span>
                  }
                >
                  Chegue com 10 minutos de antecedência e leve um documento com foto.
                </Alert>
                <Card>
                  <CardBody>
                    <Stack gap={4}>
                      <Stack gap={2}>
                        <p className="eds-text-label">Protocolo do agendamento</p>
                        <Stack direction="row" wrap gap={3}>
                          <strong className="portal-protocol">{booking.protocol}</strong>
                          <CopyButton size="sm" text={booking.protocol} />
                        </Stack>
                      </Stack>
                      <DescriptionList
                        columns={2}
                        items={[
                          { label: 'Unidade', value: booking.unit },
                          { label: 'Endereço', value: booking.address },
                          { label: 'Data', value: fullDate(booking.date) },
                          { label: 'Horário', value: booking.time },
                          { label: 'Assunto', value: booking.subject },
                          { label: 'Nome', value: booking.name },
                          { label: 'CPF', value: hideCpf(booking.cpf) },
                          { label: 'E-mail', value: booking.email },
                        ]}
                      />
                    </Stack>
                  </CardBody>
                </Card>
                <p className="eds-text-small portal-muted">
                  Demonstração: o agendamento existe só neste navegador e nenhum e-mail foi enviado.
                </p>
                <Stack direction="row" wrap gap={2}>
                  <Button variant="primary" onClick={() => window.print()}>
                    Imprimir comprovante
                  </Button>
                  <Button onClick={reset}>Fazer outro agendamento</Button>
                  <Button href={href.home}>Voltar ao início</Button>
                </Stack>
              </Stack>
            ) : (
              <>
                <Alert tone="info" title="Demonstração">
                  Este site é fictício. Nenhum dado sai do seu navegador; use dados inventados.
                </Alert>
                <form
                  {...formProps}
                  aria-label="Agendar atendimento"
                  aria-busy={sending || undefined}
                >
                  <Stack gap={5}>
                    <ErrorSummary {...summaryProps} />

                    <OptionCardGroup
                      legend="Unidade de atendimento"
                      name="unidade"
                      required
                      value={unit}
                      onValueChange={changeUnit}
                      error={errorOf('unidade')}
                    >
                      {units.map((u) => (
                        <OptionCard
                          key={u.id}
                          type="radio"
                          value={u.id}
                          title={u.name}
                          description={`${u.address}. ${u.text}`}
                          icon={<IconDisc>{glyph(u.icon)}</IconDisc>}
                          mark={glyph('M5 12l5 5 9-10')}
                          data-eds-error-message="Escolha a unidade de atendimento."
                        />
                      ))}
                    </OptionCardGroup>

                    <Field label="Assunto" required error={errorOf('assunto')}>
                      <Select
                        name="assunto"
                        defaultValue=""
                        data-eds-error-message="Escolha o assunto do atendimento."
                      >
                        <option value="">Selecione</option>
                        {categories.map((category) => (
                          <optgroup key={category.slug} label={category.name}>
                            {services
                              .filter((s) => s.cat === category.slug)
                              .map((s) => (
                                <option key={s.slug} value={s.slug}>
                                  {s.name}
                                </option>
                              ))}
                          </optgroup>
                        ))}
                      </Select>
                    </Field>

                    <Field
                      label="Data"
                      required
                      error={errorOf('data')}
                      helper="Fins de semana, feriados e dias lotados ficam bloqueados."
                    >
                      <DatePicker
                        name="data"
                        min={min}
                        max={max}
                        disableWeekends
                        isDateDisabled={(day) => {
                          const iso = toIso(day);
                          return holidays.includes(iso) || isFullDay(iso);
                        }}
                        value={date}
                        onValueChange={(iso) => changeDate(iso)}
                        data-eds-error-message="Escolha uma data disponível."
                      />
                    </Field>

                    {date && unit ? (
                      <Fieldset
                        legend="Horário"
                        error={slotError}
                        helper={`${morning.length + afternoon.length} horários livres em ${fullDate(date)}.`}
                      >
                        <Stack gap={3}>
                          <Slots label="Manhã" slots={morning} value={time} onChange={setTime} />
                          <Slots label="Tarde" slots={afternoon} value={time} onChange={setTime} />
                        </Stack>
                      </Fieldset>
                    ) : (
                      <p className="eds-text-small portal-muted" role="status">
                        Escolha a unidade e a data para ver os horários livres.
                      </p>
                    )}

                    <Fieldset legend="Seus dados">
                      <Stack gap={4}>
                        <Field label="Nome completo" required error={errorOf('nome')}>
                          <Input
                            name="nome"
                            autoComplete="name"
                            placeholder="Ex.: Maria Exemplo"
                            data-eds-error-message="Informe o seu nome completo."
                          />
                        </Field>
                        <Grid>
                          <GridItem span={12} spanSm={6}>
                            <Field
                              label="CPF"
                              required
                              error={errorOf('cpf')}
                              helper="Para testar: 529.982.247-25"
                            >
                              <Input
                                name="cpf"
                                mask="cpf"
                                validate="cpf"
                                inputMode="numeric"
                                autoComplete="off"
                                data-eds-error-message="Informe um CPF válido, com 11 números."
                              />
                            </Field>
                          </GridItem>
                          <GridItem span={12} spanSm={6}>
                            <Field label="E-mail" required error={errorOf('email')}>
                              <Input
                                name="email"
                                type="email"
                                autoComplete="email"
                                data-eds-error-message="Informe um e-mail válido."
                              />
                            </Field>
                          </GridItem>
                        </Grid>
                      </Stack>
                    </Fieldset>

                    <div>
                      <Button type="submit" variant="primary" size="lg" loading={sending}>
                        {sending ? 'Agendando…' : 'Confirmar agendamento'}
                      </Button>
                    </div>
                  </Stack>
                </form>
              </>
            )}
          </Stack>
        </PageBody>
      </Page>
    </Container>
  );
}
