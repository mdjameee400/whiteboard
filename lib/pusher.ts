import Pusher from 'pusher'

const pusherAppId = process.env.PUSHER_APP_ID
const pusherKey = process.env.PUSHER_KEY
const pusherSecret = process.env.PUSHER_SECRET
const pusherCluster = process.env.PUSHER_CLUSTER || 'mt1'

let pusherInstance: Pusher | null = null

if (pusherAppId && pusherKey && pusherSecret) {
  try {
    pusherInstance = new Pusher({
      appId: pusherAppId,
      key: pusherKey,
      secret: pusherSecret,
      cluster: pusherCluster,
      useTLS: true,
    })
  } catch (err) {
    console.error('Failed to initialize Pusher server instance:', err)
  }
}

export async function broadcastPusherEvent(channel: string, event: string, data: Record<string, unknown>) {
  if (!pusherInstance) {
    return
  }
  try {
    await pusherInstance.trigger(channel, event, data)
  } catch (err) {
    console.error(`Error triggering Pusher event "${event}" on channel "${channel}":`, err)
  }
}
