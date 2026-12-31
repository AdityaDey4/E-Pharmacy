import { useState, type FormEvent } from 'react'
import { readError } from '@/lib/errors'

type Errors<T> = Partial<Record<keyof T, string>>

interface Options<T> {
  initial: T
  validate: (values: T) => Errors<T>
  submit: (values: T) => Promise<void>
}

/** Keeps what was typed after a failure and puts each error by its field. */
export function useForm<T extends Record<string, string | boolean>>({
  initial,
  validate,
  submit,
}: Options<T>) {
  const [values, setValues] = useState(initial)
  const [errors, setErrors] = useState<Errors<T>>({})
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  function set<K extends keyof T>(name: K, value: T[K]) {
    setValues((current) => ({ ...current, [name]: value }))
    setErrors((current) => ({ ...current, [name]: undefined }))
  }

  function showErrors(form: HTMLFormElement, found: Errors<T>) {
    setErrors(found)
    const first = Object.keys(values).find((name) => found[name])
    if (first) (form.elements.namedItem(first) as HTMLElement | null)?.focus()
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    setFormError('')

    const found = validate(values)
    if (Object.values(found).some(Boolean)) return showErrors(form, found)

    setSubmitting(true)
    try {
      await submit(values)
    } catch (error) {
      const { message, fields } = readError(error)
      const onFields = Object.keys(fields).some((name) => name in values)
      if (onFields) {
        // Wait for the inputs to be enabled again before focusing one.
        setTimeout(() => showErrors(form, fields as Errors<T>))
      } else {
        setFormError(message)
      }
    } finally {
      setSubmitting(false)
    }
  }

  return { values, set, errors, formError, submitting, onSubmit }
}
