import type { ServiceOrder } from '../../types'

/** Dados de exemplo usados apenas no modo local de desenvolvimento. */

export function todayIso(offsetDays = 0): string {
  const date = new Date()
  date.setDate(date.getDate() + offsetDays)
  return date.toISOString().slice(0, 10)
}

export function seedOrders(): ServiceOrder[] {
  const now = new Date().toISOString()
  return [
    {
      id: 'seed-1',
      numeroOS: 'OS-2026-0001',
      aflCode: 'AFL-1024',
      oc: 'OC-88421',
      os: 'OS-CLI-5521',
      osFamEntrega: 'FAM-E-7781',
      osFamInstalacao: '',
      siteId: 'SITE-SP-014',
      endId: 'END-2201',
      cliente: 'Padaria Pão Quente',
      vendor: 'Forno elétrico Turbo 240L',
      descricao: 'Substituição da resistência inferior e revisão do termostato.',
      status: 'Em andamento',
      prioridade: 'Alta',
      responsavel: 'Carlos Mendes',
      dataAbertura: todayIso(-2),
      dataPrevista: todayIso(1),
      dataConclusao: '',
      valor: '480.00',
      observacoes: 'Cliente pediu retorno até sexta pela manhã.',
      criadoEm: now,
      atualizadoEm: now,
      anexos: [],
      comentarios: [],
    },
    {
      id: 'seed-2',
      numeroOS: 'OS-2026-0002',
      aflCode: 'AFL-2088',
      oc: 'OC-99310',
      os: 'OS-CLI-5688',
      osFamEntrega: '',
      osFamInstalacao: 'FAM-I-4120',
      siteId: 'SITE-RJ-007',
      endId: 'END-3310',
      cliente: 'Mercado Central',
      vendor: 'Câmara fria 8m³',
      descricao: 'Verificação de vazamento no circuito de refrigeração.',
      status: 'Aberta',
      prioridade: 'Urgente',
      responsavel: 'Juliana Souza',
      dataAbertura: todayIso(-1),
      dataPrevista: todayIso(-1),
      dataConclusao: '',
      valor: '950.00',
      observacoes: '',
      criadoEm: now,
      atualizadoEm: now,
      anexos: [],
      comentarios: [],
    },
    {
      id: 'seed-3',
      numeroOS: 'OS-2026-0003',
      aflCode: 'AFL-3310',
      oc: 'OC-77120',
      os: 'OS-CLI-5702',
      osFamEntrega: 'FAM-E-7902',
      osFamInstalacao: 'FAM-I-4201',
      siteId: 'SITE-MG-003',
      endId: 'END-1180',
      cliente: 'Condomínio Vila Verde',
      vendor: 'Portão eletrônico PPA',
      descricao: 'Troca da placa de comando e ajuste dos fins de curso.',
      status: 'Concluída',
      prioridade: 'Média',
      responsavel: 'Carlos Mendes',
      dataAbertura: todayIso(-6),
      dataPrevista: todayIso(-3),
      dataConclusao: todayIso(-3),
      valor: '320.00',
      observacoes: 'Serviço aprovado pelo síndico.',
      criadoEm: now,
      atualizadoEm: now,
      anexos: [],
      comentarios: [],
    },
  ]
}
