import { useCallback } from 'react'
import { useStore } from 'zustand'
import type { CurriculumText } from '../core/curriculum/types'
import type { Msg } from '../core/messages'
import { methods } from '../core/registry'
import { en } from './en'
import { vi } from './vi'
import { localeStore, type Locale } from './locale'

export type MessageKey = keyof typeof en

export type MessageParams = Record<string, string | number>

export type TFunction = (key: MessageKey, params?: MessageParams) => string

const dictionaries: Record<Locale, Record<MessageKey, string>> = { en, vi }

/** Replace each `{name}` with `params[name]`; placeholders without a param stay as written. */
export function format(template: string, params?: MessageParams): string {
  if (!params) return template
  return template.replace(/\{(\w+)\}/g, (whole, name: string) =>
    Object.prototype.hasOwnProperty.call(params, name) ? String(params[name]) : whole,
  )
}

/** Look up and format a message for a locale (falls back to English for a missing entry). */
export function translate(locale: Locale, key: MessageKey, params?: MessageParams): string {
  return format(dictionaries[locale][key] ?? en[key], params)
}

/** The active locale; `en` until the learner has chosen one. */
export function useLocale(): Locale {
  return useStore(localeStore, (s) => s.locale) ?? 'en'
}

/** A translator bound to the active locale; re-renders the caller when the locale changes. */
export function useT(): TFunction {
  const locale = useLocale()
  return useCallback((key, params) => translate(locale, key, params), [locale])
}

/** Render a core message (id plus params) as text with the given translator. */
export function tm(t: TFunction, msg: Msg): string {
  return t(msg.id, msg.params)
}

/** Curriculum text for the active locale, falling back to English when a method has none for it. */
export function useCurriculumText(methodId = 'beginner'): CurriculumText {
  const locale = useLocale()
  const text = methods.get(methodId)!.text
  return text[locale] ?? text.en
}
