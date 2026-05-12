/**
 * Unit tests for UIOverlay.
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { UIOverlay } from '../src/UIOverlay.js';

describe('UIOverlay', () => {
  let container;
  let overlay;

  beforeEach(() => {
    container = document.createElement('div');
    container.id = 'overlay';
    document.body.appendChild(container);
    overlay = new UIOverlay(container);
  });

  afterEach(() => {
    container.remove();
  });

  // --- Constructor ---

  it('creates loading screen element', () => {
    expect(overlay.loadingElement).toBeDefined();
    expect(overlay.loadingElement.id).toBe('loading-screen');
  });

  it('creates entry prompt element', () => {
    expect(overlay.promptElement).toBeDefined();
    expect(overlay.promptElement.id).toBe('entry-prompt');
  });

  it('creates exit button element', () => {
    expect(overlay.exitButton).toBeDefined();
    expect(overlay.exitButton.id).toBe('exit-button');
  });

  it('creates fallback element', () => {
    expect(overlay.fallbackElement).toBeDefined();
    expect(overlay.fallbackElement.id).toBe('webgl-fallback');
  });

  it('appends all elements to the container', () => {
    expect(container.contains(overlay.loadingElement)).toBe(true);
    expect(container.contains(overlay.promptElement)).toBe(true);
    expect(container.contains(overlay.exitButton)).toBe(true);
    expect(container.contains(overlay.fallbackElement)).toBe(true);
  });

  // --- Loading screen ---

  it('showLoading makes loading screen visible', () => {
    overlay.showLoading(0.5);
    expect(overlay.loadingElement.style.display).toBe('flex');
  });

  it('showLoading updates progress bar width', () => {
    overlay.showLoading(0.75);
    expect(overlay.progressBar.style.width).toBe('75%');
  });

  it('showLoading clamps progress to 0-100%', () => {
    overlay.showLoading(1.5);
    expect(overlay.progressBar.style.width).toBe('100%');

    overlay.showLoading(-0.5);
    expect(overlay.progressBar.style.width).toBe('0%');
  });

  it('hideLoading sets opacity to 0', () => {
    overlay.showLoading(1);
    overlay.hideLoading();
    expect(overlay.loadingElement.style.opacity).toBe('0');
  });

  // --- Entry prompt ---

  it('showEntryPrompt displays the prompt with building name', () => {
    overlay.showEntryPrompt('Education');
    expect(overlay.promptElement.style.display).toBe('block');
    expect(overlay.promptElement.textContent).toBe('Press E to enter Education');
  });

  it('hideEntryPrompt hides the prompt', () => {
    overlay.showEntryPrompt('Education');
    overlay.hideEntryPrompt();
    expect(overlay.promptElement.style.display).toBe('none');
  });

  // --- Exit button ---

  it('showExitButton makes the button visible', () => {
    overlay.showExitButton();
    expect(overlay.exitButton.style.display).toBe('block');
  });

  it('showExitButton attaches click handler', () => {
    const handler = vi.fn();
    overlay.showExitButton(handler);
    overlay.exitButton.click();
    expect(handler).toHaveBeenCalledOnce();
  });

  it('hideExitButton hides the button', () => {
    overlay.showExitButton();
    overlay.hideExitButton();
    expect(overlay.exitButton.style.display).toBe('none');
  });

  it('hideExitButton removes click handler', () => {
    const handler = vi.fn();
    overlay.showExitButton(handler);
    overlay.hideExitButton();
    overlay.exitButton.click();
    expect(handler).not.toHaveBeenCalled();
  });

  it('showExitButton replaces previous handler', () => {
    const handler1 = vi.fn();
    const handler2 = vi.fn();
    overlay.showExitButton(handler1);
    overlay.showExitButton(handler2);
    overlay.exitButton.click();
    expect(handler1).not.toHaveBeenCalled();
    expect(handler2).toHaveBeenCalledOnce();
  });

  // --- WebGL fallback ---

  it('showFallback makes fallback visible', () => {
    overlay.showFallback();
    expect(overlay.fallbackElement.style.display).toBe('flex');
  });

  it('exit button has accessible aria-label', () => {
    expect(overlay.exitButton.getAttribute('aria-label')).toBe('Exit building');
  });
});
