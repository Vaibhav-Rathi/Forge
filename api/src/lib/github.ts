const TIMEOUT = 10 * 1000

export const authorizeUrl = (state: string)=>{
    const url = new URL('https://github.com/login/oauth/authorize')
    url.searchParams.set('client_id', process.env.GITHUB_CLIENT_ID!)
    url.searchParams.set('redirect_uri', process.env.GITHUB_CALLBACK_URL!)
    url.searchParams.set('scope', 'read:user public_repo')
    url.searchParams.set('state', state)
    return url.toString()
}

export const exchangeCode = async (code: string)=>{
    const response = await fetch('https://github.com/login/oauth/access_token', {
        method: 'POST',
        headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
        body: JSON.stringify({
            client_id: process.env.GITHUB_CLIENT_ID,
            client_secret: process.env.GITHUB_CLIENT_SECRET,
            redirect_uri: process.env.GITHUB_CALLBACK_URL,
            code,
        }),
        signal: AbortSignal.timeout(TIMEOUT),
    })
    // GitHub answers 200 even when the exchange fails, so check the body too
    const body = await response.json() as { access_token?: string, scope?: string, error?: string }
    if (!response.ok || !body.access_token) throw new Error(`GitHub code exchange failed: ${body.error ?? response.status}`)
    return { token: body.access_token, scopes: (body.scope ?? '').split(',') }
}

export const getGithubId = async (token: string)=>{
    const response = await fetch('https://api.github.com/user', {
        headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${token}`, 'User-Agent': 'Forge' },
        signal: AbortSignal.timeout(TIMEOUT),
    })
    if (!response.ok) throw new Error(`GitHub user request failed: ${response.status}`)
    const body = await response.json() as { id: number }
    return String(body.id)
}

// Cancels the token on GitHub's side
export const revokeToken = async (token: string)=>{
    const id = process.env.GITHUB_CLIENT_ID!
    const basic = Buffer.from(`${id}:${process.env.GITHUB_CLIENT_SECRET}`).toString('base64')
    const response = await fetch(`https://api.github.com/applications/${id}/token`, {
        method: 'DELETE',
        headers: {
            Accept: 'application/vnd.github+json',
            Authorization: `Basic ${basic}`,
            'Content-Type': 'application/json',
            'User-Agent': 'Forge',
        },
        body: JSON.stringify({ access_token: token }),
        signal: AbortSignal.timeout(TIMEOUT),
    })
    if (!response.ok) throw new Error(`GitHub token revoke failed: ${response.status}`)
}
