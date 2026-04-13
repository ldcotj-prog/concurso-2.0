// catalog.js — Catálogo completo de produtos

const dl = (id) => `https://drive.google.com/file/d/${id}/view?usp=sharing`;

module.exports = {
  pix:      '31.852.681/0001-40',
  fmt:      (v) => `R$ ${Number(v).toFixed(2).replace('.', ',')}`,
  driveLink: dl,

  // ─── PARACATU 2026 ──────────────────────────────────────
  paracatu: {
    preco:  19.90,
    combo:  49.90,
    info:   'IBGP | 272 vagas | Prova: 23/08/2026',
    areas: [
      {
        id: 'saude', emoji: '🏥', nome: 'Área da Saúde',
        cargos: [
          { id: 'enfermagem',    nome: 'Enfermagem',                   pags: 189, drive: '11WOBOciw_BI97Q06gecjAGw2zf5PSaUP', esp: 'SUS, PNAB, Vigilância em Saúde, PNI, SAE, Diagnósticos NANDA-I' },
          { id: 'farmacia',      nome: 'Farmácia',                     pags: 153, drive: '1BARdFb1Shn67GgbY2UQb2J2YnOSaTdKH', esp: 'Farmacologia, Assistência Farmacêutica no SUS, Farmácia Hospitalar' },
          { id: 'radiologia',    nome: 'Radiologia',                   pags: 138, drive: '14T3hfv_nN31yftXHOO01ckqtpApftjlS', esp: 'Dir. Constitucional, Dir. Penal, ECA, CTB, Legislação Paracatu' },
          { id: 'odontologia',   nome: 'Odontologia',                  pags: 155, drive: '1t5bgQ8KO42iF8uHq_tAAYoAnyIUjGDOd', esp: 'Diagnóstico de lesões bucais, Clínica odontológica, Saúde bucal coletiva' },
          { id: 'fisioterapia',  nome: 'Fisioterapia',                 pags: 208, drive: '17TPGOpHmlFDQ60EOV2tgi84P4iHPaeMo', esp: 'Cinesioterapia, Fisioterapia traumato-ortopédica e respiratória' },
          { id: 'analises',      nome: 'Técnico em Análises Clínicas', pags: 214, drive: '1ebLoNgQV1oj5n-U8FntI7BwUDTh-BD3v', esp: 'Hematologia, Bioquímica, Microbiologia, Parasitologia, Imunologia' },
          { id: 'vigilancia',    nome: 'Vigilância Sanitária',         pags: 154, drive: '1cW4p_i14mpndi1tG4BKdyltt1wJsxwD1', esp: 'Legislação sanitária, ANVISA, Vigilância de alimentos, Epidemiologia' },
        ],
      },
      {
        id: 'educacao', emoji: '📚', nome: 'Área da Educação',
        cargos: [
          { id: 'peb',           nome: 'PEB — Professor Ed. Básica',   pags: 144, drive: '1E_o-V90wpR7n2IEaDoOKwUfDWHj8XtE9', esp: 'Dir. Humanos, Dir. Constitucional, Dir. Penal, ECA, Legislação Paracatu' },
          { id: 'peb_arte',      nome: 'PEB Arte',                     pags: 199, drive: '1qJPU4g0SY8CrW8NnGsLLOXEYfJt22CDU', esp: 'Dir. Humanos, Dir. Constitucional, Dir. Penal, ECA, Legislação Paracatu' },
          { id: 'peb_historia',  nome: 'PEB História',                 pags: 154, drive: '1n6o94UX-O6JByb3Z-cZFdNfW0Cz8bw3t', esp: 'História do Brasil, MG e Paracatu, Historiografia, Didática' },
          { id: 'supervisor',    nome: 'Supervisor Escolar',           pags: 173, drive: '1V0_kUF9j-Sg30PAKCKVjMIUIuA3MYuSn', esp: 'Gestão escolar, LDB/PNE/FUNDEB, Avaliação educacional' },
          { id: 'ed_creche',     nome: 'Educador de Creche',           pags: 117, drive: '1oUtYuq0zC9u7JT7FZOucGdY9Up3Iytie', esp: 'Legislação da 1ª infância, Desenvolvimento 0-3 anos, O cuidar e o educar' },
          { id: 'bibliotecario', nome: 'Bibliotecário',                pags: 196, drive: '18rI6YD0DCkN1pFck5cUQHNqi-HvD5Rn9', esp: 'Biblioteconomia, Catalogação, Gestão de acervos, Biblioteca escolar' },
        ],
      },
      {
        id: 'administrativa', emoji: '🗂', nome: 'Área Administrativa',
        cargos: [
          { id: 'oficial_adm',   nome: 'Oficial Administrativo',       pags: 264, drive: '1_l4E0WBtUVRDNK-7fJ0FSgeZvhHjMDXm', esp: 'Administração pública, Dir. administrativo, Gestão de documentos' },
          { id: 'aux_sec',       nome: 'Auxiliar de Secretaria',       pags: 161, drive: '16V9biF2pt8wi6_WF2Pm-z0wd7k5QUr-t', esp: 'Adm. pública, Redação oficial, Atendimento ao público, Protocolo' },
          { id: 'adm_aux',       nome: 'Administração / Aux. Adm.',    pags: 194, drive: '1b472UpWf_atmsvGNZx1TW_hTSij4tUs3', esp: 'Administração geral, Gestão de processos, Comunicação organizacional' },
          { id: 'almoxarifado',  nome: 'Almoxarifado',                 pags: 197, drive: '1Y5ukBkkFRKgDIuO_1L80Cf2wwIgESSL4', esp: 'Gestão de estoques, Patrimônio, Compras públicas, Licitações' },
          { id: 'assist_social', nome: 'Assistente Social',            pags: 230, drive: '1FEBX-QOXOTFa0HjYlaLr67tIpb8XOFwS', esp: 'Fundamentos do Serviço Social, ECA, Serviço Social no SUS' },
          { id: 'contabilidade', nome: 'Contabilidade',                pags: 205, drive: '1sgvfIFMceGQcdr2UB5ZXdGm8d9s8-DSn', esp: 'Contabilidade geral, Orçamento público PPA/LDO/LOA, LRF' },
        ],
      },
      {
        id: 'juridica', emoji: '⚖', nome: 'Jurídica / Segurança',
        cargos: [
          { id: 'advogado',      nome: 'Advogado',                     pags: 135, drive: '16pY7zg2WAkbEizMNE9sNcAV4kS8ntlWh', esp: 'Dir. Constitucional, Dir. Administrativo, Dir. Penal, CTB, ECA' },
          { id: 'gcm',           nome: 'GCM — Guarda Civil Municipal', pags: 182, drive: '16mafamGWMgnkknq93HLGaKIUjMu3-uYQ', esp: 'Segurança Pública, Estatuto das Guardas, Dir. Penal, CTB, Uso da Força' },
          { id: 'psicologia',    nome: 'Psicologia',                   pags: 136, drive: '1pEDCbigbYlXzaxfNcLpc7dV_fZ5_DAmF', esp: 'Dir. Humanos, Dir. Constitucional, Dir. Administrativo, ECA' },
          { id: 'vigia',         nome: 'Vigia',                        pags: 169, drive: '1TgUBmun-TwEnSFj2kdbTnYFLadXEG0b-', esp: 'Controle de acesso, Prevenção incêndios, Primeiros socorros' },
        ],
      },
      {
        id: 'tecnica', emoji: '⚙', nome: 'Área Técnica',
        cargos: [
          { id: 'eng_el1',       nome: 'Engenharia Elétrica vol.1',    pags: 152, drive: '1dGoopWYwiSxcTCakC0xEtV4w_a3qKBy6', esp: 'Eletrotécnica, Instalações elétricas, Normas ABNT' },
          { id: 'eng_el2',       nome: 'Engenharia Elétrica vol.2',    pags: 152, drive: '1m_pP7UFGGo9LrDCb4yAuEKKF0IP3YmOW', esp: 'Instalações avançadas, Projetos elétricos, Normas de segurança' },
          { id: 'eng_amb',       nome: 'Engenheiro Ambiental',         pags: 189, drive: '1K3KR5tKryLmYhIwMKIIXVz9-YbLMGjyA', esp: 'Saneamento ambiental, Gestão ambiental ISO 14001' },
          { id: 'motorista',     nome: 'Motorista',                    pags: 204, drive: '18EFNToV5gZ2yBzBXHN5pNQvaSpP7vGJF', esp: 'CTB completo, Direção defensiva, Veículos especiais' },
        ],
      },
    ],
  },

  // ─── BURITIS (entrega manual) ────────────────────────────
  buritis: {
    preco: 19.90,
    combo: 49.90,
    areas: [
      { id: 'saude',    emoji: '🏥', nome: 'Área da Saúde',      qtd: 35 },
      { id: 'social',   emoji: '🤝', nome: 'Assistência Social', qtd: 20 },
      { id: 'educacao', emoji: '📚', nome: 'Área da Educação',   qtd: 9  },
    ],
    cargos: {
      saude: [
        'ACS ESF VI Canaã','ACS ESF VII Veredas','ACS Serra Bonita','ACS Vila Rosa e Região',
        'ACS Vila Palmeira e Região','ACS Barriguda II e Região','ACS Vila Serrana','ACS Coopago e Região',
        'Agente de Combate às Endemias','Auxiliar em Saúde Bucal','Técnico em Saúde Bucal',
        'Dentista','Enfermeiro','Técnico em Enfermagem','Recepcionista','Artesão CAPS',
        'Assistente Social CAPS','Técnico em Enfermagem CAPS','Pedagogo CAPS','Psicólogo CAPS',
        'Assistente Social E-Multi','Fisioterapeuta E-Multi','Psicólogo E-Multi',
        'Nutricionista E-Multi','Educador Físico E-Multi','Farmacêutico E-Multi',
        'Técnico em Imobilização Ortopédica','Auxiliar de Análise Clínica','Digitador',
        'Psicólogo — Autismo e TDAH','Terapeuta Ocupacional — Autismo e TDAH',
        'Fisioterapeuta — Autismo e TDAH','Psicopedagogo — Autismo e TDAH',
        'Nutricionista — Autismo e TDAH','Fonoaudiólogo — Autismo e TDAH',
      ],
      social: [
        'Auxiliar de Coordenação SEMAS','Advogado SEMAS','Assistente Social SEMAS',
        'Nutricionista SEMAS','Pedagogo SEMAS','Psicólogo SEMAS',
        'Auxiliar de Cozinha e Limpeza','Auxiliar de Carga e Descarga','Agente Social',
        'Atendente de Projeto','Cozinheira','Cuidador Social Diurno','Cuidador Social Noturno',
        'Educador Social','Visitador do Cadastro Único','Horticultor',
        'Instrutor de Artesanato','Motorista','Orientador de Oficinas Socioeducativas','Padeiro',
      ],
      educacao: [
        'Assistente de Sala de Aula','Professor de AEE','Secretário Escolar',
        'Educador Social — Educação','Professor PII Inglês','Professor PII Português',
        'Professor PII Educação Física','Professor PI Educação Física','Monitor de Educação Infantil',
      ],
    },
  },

  // ─── OUTROS SERVIÇOS ─────────────────────────────────────
  prevest: { pontual: 595.90, padrao: 745.00 },
  info: [
    { id: 'presencial',  nome: 'Presencial 9 meses', cartao: '9x R$ 311,92',  avista: 'R$ 2.456,37' },
    { id: 'empresarial', nome: 'Empresarial 3 meses', cartao: '10x R$ 99,79', avista: 'R$ 899,90' },
    { id: 'online',      nome: 'Online',              cartao: '10x R$ 29,79', avista: 'R$ 297,90' },
  ],
  cursos: [
    { id: 'ia',    nome: 'IA para Negócios',               valor: 397.90 },
    { id: 'adm',   nome: 'Auxiliar Administrativo Online', valor: 397.90 },
    { id: 'gest',  nome: 'Gestão Empresarial Completo',    valor: 297.90 },
    { id: 'quim',  nome: 'Química para Vestibulares',      valor: 197.90 },
    { id: 'excel', nome: 'Excel do Zero ao Avançado',      valor: 197.90 },
    { id: 'port',  nome: 'Português e Redação',            valor: 197.90 },
  ],
};
