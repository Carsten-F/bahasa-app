import { describe, expect, it } from 'vitest'
import { speakMode } from './recognize'

describe('speakMode', () => {
  it('uses recognition when available and the mic is allowed', () => {
    expect(speakMode({ hasRecognition: true, hasMediaRecorder: true, micDenied: false })).toBe('recognize')
  })
  it('falls back to recording only without speech recognition', () => {
    expect(speakMode({ hasRecognition: false, hasMediaRecorder: true, micDenied: false })).toBe('record-only')
  })
  it('skips when the microphone is denied', () => {
    expect(speakMode({ hasRecognition: true, hasMediaRecorder: true, micDenied: true })).toBe('skip')
  })
  it('skips when neither recognition nor recording exists', () => {
    expect(speakMode({ hasRecognition: false, hasMediaRecorder: false, micDenied: false })).toBe('skip')
  })
})
