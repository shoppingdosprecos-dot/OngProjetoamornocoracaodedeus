import type { AidCategoryId, FormGroupKind } from './types/aid';

export type CatalogFilterGroup = 'mobilidade' | 'protese' | 'cuidados';

export interface AidCatalogItem {
  id: AidCategoryId;
  title: string;
  shortTitle: string;
  description: string;
  formGroup: FormGroupKind;
  filterGroup: CatalogFilterGroup;
  imageUrl?: string;
  svgKind?: 'muletas' | 'fraldas' | 'medicacoes';
  requiredSummary: string[];
  deliveryNote: string;
}

export const HERO_IMAGE_URL = '/src/assets/images/hero_amor_coracao_1795832542060.jpg';

export const AID_CATALOG: AidCatalogItem[] = [
  {
    id: 'cadeira_rodas',
    title: 'Cadeira de Rodas',
    shortTitle: 'Cadeira de Rodas',
    description:
      'Cadeiras manuais dobráveis com apoio de pés e estrutura reforçada ajustada ao peso do beneficiário.',
    formGroup: 'mobility_bed',
    filterGroup: 'mobilidade',
    imageUrl: '/src/assets/images/icon3d_cadeira_rodas_1795832543315.jpg',
    requiredSummary: ['Nome completo', 'Endereço completo', 'Telefone', 'Peso (kg)', 'Foto do RG (frente)'],
    deliveryNote: 'Higienizada e calibrada conforme o peso informado antes da entrega.',
  },
  {
    id: 'cadeira_higienica',
    title: 'Cadeira Higiênica',
    shortTitle: 'Cadeira Higiênica',
    description:
      'Cadeira de banho e uso sanitário com rodízios traváveis e assento anatômico resistente à umidade.',
    formGroup: 'mobility_bed',
    filterGroup: 'mobilidade',
    imageUrl: '/src/assets/images/icon3d_cadeira_higienica_1795832543257.jpg',
    requiredSummary: ['Nome completo', 'Endereço completo', 'Telefone', 'Peso (kg)', 'Foto do RG (frente)'],
    deliveryNote: 'Ideal para segurança no banho e transferência domiciliar.',
  },
  {
    id: 'muletas',
    title: 'Muletas',
    shortTitle: 'Muletas',
    description:
      'Muletas canadenses e axilares em alumínio leve com ponteiras antiderrapantes e regulagem de altura.',
    formGroup: 'mobility_bed',
    filterGroup: 'mobilidade',
    svgKind: 'muletas',
    requiredSummary: ['Nome completo', 'Endereço completo', 'Telefone', 'Peso (kg)', 'Foto do RG (frente)'],
    deliveryNote: 'Par ajustável para recuperação ortopédica ou mobilidade assistida.',
  },
  {
    id: 'andadores',
    title: 'Andadores',
    shortTitle: 'Andadores',
    description:
      'Andadores articulados ou fixos em alumínio com apoio frontal acolchoado para equilíbrio seguro.',
    formGroup: 'mobility_bed',
    filterGroup: 'mobilidade',
    imageUrl: '/src/assets/images/icon3d_andador_1795832544935.jpg',
    requiredSummary: ['Nome completo', 'Endereço completo', 'Telefone', 'Peso (kg)', 'Foto do RG (frente)'],
    deliveryNote: 'Estrutura dobrável fácil de transportar e adaptar em casa.',
  },
  {
    id: 'cama_hospitalar',
    title: 'Cama Hospitalar',
    shortTitle: 'Cama Hospitalar',
    description:
      'Leito hospitalar com manivelas de elevação de cabeceira e pernas, grades laterais e colchão adequado.',
    formGroup: 'mobility_bed',
    filterGroup: 'mobilidade',
    imageUrl: '/src/assets/images/icon3d_cama_hospitalar_1795832544353.jpg',
    requiredSummary: ['Nome completo', 'Endereço completo', 'Telefone', 'Peso (kg)', 'Foto do RG (frente)'],
    deliveryNote: 'Entrega agendada com suporte de montagem pela equipe voluntária.',
  },
  {
    id: 'tipoia',
    title: 'Tipóia',
    shortTitle: 'Tipóia',
    description:
      'Tipóia anatômica acolchoada com alça regulável para imobilização confortável de ombro e braço.',
    formGroup: 'mobility_bed',
    filterGroup: 'mobilidade',
    imageUrl: '/src/assets/images/icon3d_tipoia_1795867457360.jpg',
    requiredSummary: ['Nome completo', 'Endereço completo', 'Telefone', 'Peso (kg)', 'Foto do RG (frente)'],
    deliveryNote: 'Informe tamanho e braço nas observações ou no campo opcional.',
  },
  {
    id: 'bota_ortopedica',
    title: 'Bota Ortopédica',
    shortTitle: 'Bota Ortopédica',
    description:
      'Bota imobilizadora com solado antiderrapante e cintas ajustáveis para recuperação de tornozelo e pé.',
    formGroup: 'mobility_bed',
    filterGroup: 'mobilidade',
    imageUrl: '/src/assets/images/icon3d_bota_ortopedica_1795867457734.jpg',
    requiredSummary: ['Nome completo', 'Endereço completo', 'Telefone', 'Peso (kg)', 'Foto do RG (frente)'],
    deliveryNote: 'Informe a numeração do calçado para separação correta.',
  },
  {
    id: 'protese_perna',
    title: 'Prótese de Perna Sob Medida',
    shortTitle: 'Prótese de Perna',
    description:
      'Encaminhamento e confecção de prótese ortopédica sob medida com avaliação individualizada do tempo de amputação.',
    formGroup: 'prosthetic',
    filterGroup: 'protese',
    imageUrl: '/src/assets/images/icon3d_protese_perna_1795832544361.jpg',
    requiredSummary: ['Nome completo', 'Telefone', 'Tempo de amputação'],
    deliveryNote: 'Nossa equipe entra em contato para agendar avaliação e medidas presenciais.',
  },
  {
    id: 'fraldas_geriatricas',
    title: 'Fraldas Geriátricas',
    shortTitle: 'Fraldas Geriátricas',
    description:
      'Fornecimento solidário de pacotes de fraldas geriátricas de alta absorção nos tamanhos P, M, G e EG.',
    formGroup: 'diapers',
    filterGroup: 'cuidados',
    svgKind: 'fraldas',
    requiredSummary: ['Nome completo', 'Endereço completo', 'Telefone', 'Tamanho da fralda (P/M/G/EG)'],
    deliveryNote: 'Selecione o tamanho exato conforme peso e medida da cintura.',
  },
  {
    id: 'medicacoes',
    title: 'Medicações',
    shortTitle: 'Medicações',
    description:
      'Apoio assistencial para fornecimento de medicamentos prescritos mediante validação da receita atualizada.',
    formGroup: 'medications',
    filterGroup: 'cuidados',
    svgKind: 'medicacoes',
    requiredSummary: ['Nome completo', 'Endereço completo', 'Foto da receita atualizada'],
    deliveryNote: 'Receitas recentes garantem dispensação segura e orientação correta.',
  },
];
