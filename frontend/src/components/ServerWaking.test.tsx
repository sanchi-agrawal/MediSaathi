// @vitest-environment jsdom
import { afterEach,expect,it,vi } from 'vitest'
import { act,cleanup,fireEvent,render,screen } from '@testing-library/react'
import { ServerWaking,WAKE_RETRY_SECONDS } from './ServerWaking'
import { setLanguage } from '../lib/language'

afterEach(()=>{cleanup();vi.useRealTimers();setLanguage('en')})

it('shows elapsed time while the server wakes and does not retry on its own while a request is still pending',()=>{
  vi.useFakeTimers();const retry=vi.fn()
  render(<ServerWaking failed={false} onRetry={retry}/>)
  expect(screen.getByRole('status').textContent).toContain('Waking up MediSaathi')
  act(()=>{vi.advanceTimersByTime(12_000)})
  expect(screen.getByText('12 s')).toBeTruthy()
  expect(retry).not.toHaveBeenCalled()
})

it('retries automatically after a failure, then asks the visitor to check again',()=>{
  vi.useFakeTimers();const retry=vi.fn()
  render(<ServerWaking failed onRetry={retry}/>)
  expect(screen.getByText(/Trying again automatically/)).toBeTruthy()
  act(()=>{vi.advanceTimersByTime(20_000)})
  expect(retry).toHaveBeenCalledTimes(5)
  act(()=>{vi.advanceTimersByTime(WAKE_RETRY_SECONDS*1000)})
  const calls=retry.mock.calls.length
  expect(screen.getByRole('alert').textContent).toContain('The server is not answering')
  act(()=>{vi.advanceTimersByTime(30_000)})
  expect(retry).toHaveBeenCalledTimes(calls)
  fireEvent.click(screen.getByRole('button',{name:/Check again/}))
  expect(retry).toHaveBeenCalledTimes(calls+1)
  expect(screen.getByRole('status')).toBeTruthy()
})

it('is translated into Hindi',()=>{
  setLanguage('hi');render(<ServerWaking failed={false} onRetry={()=>{}}/>)
  expect(screen.getByRole('heading').textContent).toBe('MediSaathi को जगाया जा रहा है')
})
