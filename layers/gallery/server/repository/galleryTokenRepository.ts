import type { GalleryToken, GalleryTokenStatus } from '../../shared/types/types'

const tokenKey = (tokenId: string, eventId: string) => ({
  PK: `TOKEN#${tokenId}`,
  SK: `EVENT#${eventId}`,
})

class GalleryTokenRepository {
  /** Resolves the (single) token of an event through GSI2 (inverted index on `EVENT#<eventId>`). */
  async findByEventId(eventId: string): Promise<GalleryToken | undefined> {
    const result = await getDynamoDb().send(
      new QueryCommand({
        TableName: TABLE_NAME,
        IndexName: 'GSI2',
        KeyConditionExpression: 'GSI2PK = :pk',
        ExpressionAttributeValues: { ':pk': `EVENT#${eventId}` },
        Limit: 1,
      }),
    )
    const item = result.Items?.[0]
    return item ? this.mapItem(item) : undefined
  }

  /** Atomically creates the token and asserts the gallery header still exists. */
  async create(username: string, eventId: string, validDays: number): Promise<GalleryToken> {
    const tokenId = crypto.randomUUID()
    const now = new Date().toISOString()
    const item = {
      ...tokenKey(tokenId, eventId),
      GSI2PK: `EVENT#${eventId}`,
      GSI2SK: `TOKEN#${tokenId}`,
      entityType: 'TENANT_GALLERY',
      tokenId,
      eventId,
      username,
      tokenCreatedAt: galleryTokenToday(),
      tokenValidDays: validDays,
      revokedAt: null,
      createdAt: now,
      updatedAt: now,
    }

    try {
      await getDynamoDb().send(
        new TransactWriteCommand({
          TransactItems: [
            {
              Put: {
                TableName: TABLE_NAME,
                Item: item,
                ConditionExpression: 'attribute_not_exists(PK)',
              },
            },
            {
              ConditionCheck: {
                TableName: TABLE_NAME,
                Key: { PK: `USER#${username}`, SK: `GALLERY#${eventId}` },
                ConditionExpression: 'attribute_exists(PK)',
              },
            },
          ],
        }),
      )
    } catch (e) {
      if (e instanceof Error && e.name === 'TransactionCanceledException') {
        const reasons = (e as { CancellationReasons?: { Code?: string }[] }).CancellationReasons
        if (reasons?.[1]?.Code === 'ConditionalCheckFailed') {
          throw createError({ statusCode: 422, message: 'Gallery does not exist for this event' })
        }
        throw createError({ statusCode: 409, message: 'Failed to create token' })
      }
      throw e
    }
    return this.mapItem(item)
  }

  /**
   * Adds `days` to a live token, or restarts an expired one from today.
   * Optimistic on `updatedAt` so a concurrent revoke/extend is not silently overwritten.
   */
  async extend(token: GalleryToken, days: number): Promise<GalleryToken> {
    const expired = token.status === 'expired'
    const now = new Date().toISOString()
    try {
      const result = await getDynamoDb().send(
        new UpdateCommand({
          TableName: TABLE_NAME,
          Key: tokenKey(token.tokenId, token.eventId),
          UpdateExpression: 'SET tokenCreatedAt = :created, tokenValidDays = :days, updatedAt = :now',
          ConditionExpression: 'attribute_exists(PK) AND updatedAt = :prev AND revokedAt = :null',
          ExpressionAttributeValues: {
            ':created': expired ? galleryTokenToday() : token.tokenCreatedAt,
            ':days': expired ? days : token.tokenValidDays + days,
            ':now': now,
            ':prev': token.updatedAt,
            ':null': null,
          },
          ReturnValues: 'ALL_NEW',
        }),
      )
      return this.mapItem(result.Attributes as Record<string, unknown>)
    } catch (e) {
      if (e instanceof Error && e.name === 'ConditionalCheckFailedException') {
        throw createError({ statusCode: 409, message: 'Token changed concurrently, reload and retry' })
      }
      throw e
    }
  }

  async setRevoked(token: GalleryToken, revoked: boolean): Promise<GalleryToken> {
    const now = new Date().toISOString()
    try {
      const result = await getDynamoDb().send(
        new UpdateCommand({
          TableName: TABLE_NAME,
          Key: tokenKey(token.tokenId, token.eventId),
          UpdateExpression: 'SET revokedAt = :revokedAt, updatedAt = :now',
          ConditionExpression: 'attribute_exists(PK)',
          ExpressionAttributeValues: { ':revokedAt': revoked ? now : null, ':now': now },
          ReturnValues: 'ALL_NEW',
        }),
      )
      return this.mapItem(result.Attributes as Record<string, unknown>)
    } catch (e) {
      if (e instanceof Error && e.name === 'ConditionalCheckFailedException') {
        throw createError({ statusCode: 404, message: 'Token not found' })
      }
      throw e
    }
  }

  async delete(token: GalleryToken): Promise<void> {
    await getDynamoDb().send(
      new DeleteCommand({
        TableName: TABLE_NAME,
        Key: tokenKey(token.tokenId, token.eventId),
      }),
    )
  }

  private mapItem(item: Record<string, unknown>): GalleryToken {
    const tokenCreatedAt = item.tokenCreatedAt as string
    const tokenValidDays = Number(item.tokenValidDays)
    const validUntil = galleryTokenValidUntil(tokenCreatedAt, tokenValidDays)
    const revokedAt = (item.revokedAt as string | null | undefined) ?? null
    const status: GalleryTokenStatus = revokedAt
      ? 'revoked'
      : galleryTokenToday() > validUntil
        ? 'expired'
        : 'active'
    return {
      tokenId: item.tokenId as string,
      eventId: item.eventId as string,
      username: item.username as string,
      tokenCreatedAt,
      tokenValidDays,
      validUntil,
      status,
      revokedAt,
      createdAt: item.createdAt as string,
      updatedAt: item.updatedAt as string,
    }
  }
}

export const galleryTokenRepository = new GalleryTokenRepository()
