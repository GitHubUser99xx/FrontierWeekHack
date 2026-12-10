export const CASE_IDS = ['critical_missing_evidence', 'normal']
const VALID_SEVERITIES = new Set(['critical', 'normal'])

function isRecord(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function isCaseBundle(value) {
  if (
    !isRecord(value) ||
    value.schema_version !== 1 ||
    value.mode !== 'scripted replay' ||
    !isRecord(value.cases) ||
    Object.keys(value.cases).length !== CASE_IDS.length
  ) {
    return false
  }

  return CASE_IDS.every((caseId) => {
    const item = value.cases[caseId]
    return (
      isRecord(item) &&
      item.case_id === caseId &&
      VALID_SEVERITIES.has(item.severity) &&
      typeof item.diagnosis_called === 'boolean' &&
      typeof item.diagnosis === 'string' &&
      item.diagnosis.length > 0 &&
      typeof item.review_status === 'string' &&
      item.review_status.length > 0 &&
      Array.isArray(item.trace_events) &&
      item.trace_events.every((event) => typeof event === 'string')
    )
  })
}

export async function loadCaseBundle(
  url,
  { fetcher = globalThis.fetch, signal } = {},
) {
  const response = await fetcher(url, { signal })
  if (!response.ok) {
    throw new Error(`Case data could not be loaded (${response.status}).`)
  }

  const payload = await response.json()
  if (!isCaseBundle(payload)) {
    throw new Error('Case data does not match the supported replay schema.')
  }

  return payload
}
