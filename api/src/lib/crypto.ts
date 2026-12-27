import { createCipheriv, createDecipheriv, randomBytes } from 'crypto'

const key = ()=>{
    const hex = process.env.ENCRYPTION_KEY ?? ''
    if (!/^[0-9a-f]{64}$/i.test(hex)) throw new Error('ENCRYPTION_KEY must be 64 hex characters')
    return Buffer.from(hex, 'hex')
}

// AES-256-GCM. Stored as iv.tag.data, each in base64.
export const encrypt = (text: string)=>{
    const iv = randomBytes(12)
    const cipher = createCipheriv('aes-256-gcm', key(), iv)
    const data = Buffer.concat([cipher.update(text, 'utf8'), cipher.final()])
    return [iv, cipher.getAuthTag(), data].map((part)=> part.toString('base64')).join('.')
}

export const decrypt = (stored: string)=>{
    const [iv, tag, data] = stored.split('.').map((part)=> Buffer.from(part, 'base64'))
    if (!iv || !tag || !data) throw new Error('Invalid encrypted value')
    const decipher = createDecipheriv('aes-256-gcm', key(), iv, { authTagLength: 16 })
    decipher.setAuthTag(tag)
    return Buffer.concat([decipher.update(data), decipher.final()]).toString('utf8')
}
