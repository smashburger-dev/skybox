/** What the person chose in this session. */
export type Choice = { scene: string; mode: string }

declare module 'claude-code' {
  interface PluginState {
    skybox: { choice: Choice }
  }
}
