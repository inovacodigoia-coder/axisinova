// Etapa 7: pure sandbox rules, shared by preparation tests and future handlers.
// No credentials or patient data are stored by this module.
export const SANDBOX_CPF_NOT_ALLOWED = 'SANDBOX_CPF_NOT_ALLOWED'
export const SANDBOX_NAME_NOT_ALLOWED = 'SANDBOX_NAME_NOT_ALLOWED'
export const SANDBOX_IGNORED_FIELDS = ['telefone', 'email', 'rg', 'endereco', 'medico_solicitante', 'convenio'] as const
export const SANDBOX_MESSAGE = 'A homologação só aceita CPFs de teste autorizados. Use somente dados fictícios.'
export const SANDBOX_CLIENT_PREFIX = 'axis_cid_test_'
export const SANDBOX_SECRET_PREFIX = 'axis_sec_test_'

export function validSandboxCpf(value: string): boolean {
  const digits = value.replace(/\D/g, '')
  if (digits.length !== 11 || /^(\d)\1{10}$/.test(digits)) return false
  const check = (base: string) => {
    const sum = [...base].reduce((total, digit, i) => total + Number(digit) * (base.length + 1 - i), 0)
    const remainder = sum % 11
    return remainder < 2 ? '0' : String(11 - remainder)
  }
  return digits[9] === check(digits.slice(0, 9)) && digits[10] === check(digits.slice(0, 10))
}

/** Deterministic fixtures, not a statement that these numbers are unassigned CPFs. */
export function generateSandboxCpfs(): string[] {
  const digit = (base: string) => {
    const sum = [...base].reduce((total, d, i) => total + Number(d) * (base.length + 1 - i), 0)
    const remainder = sum % 11
    return remainder < 2 ? '0' : String(11 - remainder)
  }
  return Array.from({ length: 20 }, (_, i) => {
    const base = String(900000001 + i)
    const first = base + digit(base)
    return first + digit(first)
  })
}

/** Instruments keep their existing credentials; only partner credentials vary. */
export function sandboxCredentialMatches(args: {
  sandbox: boolean; partner: boolean; clientId: string; clientSecret?: string;
}): boolean {
  if (!args.partner) return true
  if (args.clientId.startsWith(SANDBOX_CLIENT_PREFIX) !== args.sandbox) return false
  return args.clientSecret === undefined || args.clientSecret.startsWith(SANDBOX_SECRET_PREFIX) === args.sandbox
}

export function sandboxCpfAllowed(sandbox: boolean, cpf: string, allowed: readonly string[]): boolean {
  if (!sandbox) return true
  const normalized = cpf.replace(/\D/g, '')
  return validSandboxCpf(normalized) && allowed.includes(normalized)
}

export function sandboxNameAllowed(sandbox: boolean, name: unknown): boolean {
  return !sandbox || (typeof name === 'string' && name.trim().startsWith('Paciente Fictício'))
}

/** Only the dedicated sandbox company blocks clinical import; parallel test activation does not. */
export function sandboxClinicalImportAllowed(company: { is_sandbox: boolean } | null): boolean {
  return company?.is_sandbox === false
}

/** Allowlist before validation: discarded contact/clinical values cannot be stored or echoed. */
export function sandboxOrderInput(body: Record<string, any>): Record<string, any> {
  const patient = body.paciente ?? body.patient ?? {}
  const exams = body.exames ?? body.exams
  return {
    protocolo_parceiro: body.protocolo_parceiro ?? body.partnerProtocol,
    paciente: { nome: patient.nome ?? patient.name, cpf: patient.cpf, data_nascimento: patient.data_nascimento ?? patient.birthDate, sexo: patient.sexo ?? patient.sex },
    exames: Array.isArray(exams) ? exams.map((item: any) => typeof item === 'string' ? item : { codigo: item?.codigo ?? item?.code }) : exams,
  }
}

export function sandboxCredentialPrefixes(sandbox: boolean, partner: boolean) {
  return sandbox && partner
    ? { client: SANDBOX_CLIENT_PREFIX, secret: SANDBOX_SECRET_PREFIX }
    : { client: 'axis_cid_', secret: 'axis_sec_' }
}