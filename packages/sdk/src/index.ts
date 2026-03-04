export interface WebhookKitConfig {
  apiKey: string
  baseUrl?: string
}

export interface PublishResult {
  queued: number
  deliveryIds: string[]
}

export class WebhookKit {
  private readonly baseUrl: string
  private readonly apiKey: string

  constructor(config: WebhookKitConfig) {
    this.apiKey = config.apiKey
    this.baseUrl = config.baseUrl ?? 'https://webhookkit.threestack.io'
  }

  async publish(eventType: string, payload: Record<string, unknown>): Promise<PublishResult> {
    const res = await fetch(this.baseUrl + '/api/v1/publish', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-API-Key': this.apiKey,
      },
      body: JSON.stringify({ eventType, payload }),
    })

    if (!res.ok) {
      const text = await res.text()
      throw new Error('WebhookKit: ' + res.status + ' ' + text)
    }

    return res.json() as Promise<PublishResult>
  }
}
