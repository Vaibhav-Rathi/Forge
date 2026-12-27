import 'dotenv/config'
import axios from 'axios'

const SANDBOX_URL = process.env.SANDBOX_URL

const call = async(route:string, body:object) =>{
    try{
        const response = await axios.post(`${SANDBOX_URL}/${route}`, body)
        return response.data
    }catch(error:any){return {error: error.response?.data?.error ?? error.message}}
}

export const createSandbox = ()=> call('create', {})

export const deleteSandbox = (sandboxId: string)=> call('delete', { sandboxId })

export const list = (sandboxId:string, path="")=>call('list', {sandboxId, path})

export const read  = (sandboxId: string, path: string)=> call('read',  { sandboxId, path })

export const write = (sandboxId: string, path: string, content: string)=> call('write', { sandboxId, path, content })

export const run = (sandboxId: string, command: string)=> call('run', { sandboxId, command })

export const fetchIssue = async (repo : string, issueNumber : number)=>{
    try{
        const token = process.env.GITHUB_TOKEN
        const github = axios.create({
            baseURL: `https://api.github.com/repos/${repo}/issues/${issueNumber}`,
            headers: { Accept: 'application/vnd.github+json', ...(token && { Authorization: `Bearer ${token}` }) },
        })
        const [{ data: issue }, { data: comments }] = await Promise.all([github.get<any>(''), github.get<any[]>('/comments')])

        return {
            title: issue.title,
            state: issue.state,
            resolved: issue.state === 'closed' && issue.state_reason !== 'not_planned' && issue.state_reason !== 'duplicate',
            closedReason: issue.state_reason,
            labels: issue.labels.map((label : any)=> label.name),
            body: issue.body,
            comments: comments.map((comment : any)=> `${comment.user?.login ?? 'ghost'}: ${comment.body}`),
        }
    }catch(error:any){return {error: error.response?.data?.message ?? error.message}}
}

export const createPR = async (sandboxId: string, repo: string, githubToken: string, branch: string, title: string, body: string)=>{
    try{
        const github = axios.create({ baseURL: 'https://api.github.com', headers: { Authorization: `Bearer ${githubToken}` } })

        // The changed files in the sandbox
        const diff = await run(sandboxId, "cd app && git add -A && git rev-parse origin/HEAD 'origin/HEAD^{tree}' && git -c core.quotePath=false diff --cached --raw --no-renames --no-abbrev origin/HEAD")
        if (diff.error || diff.exitCode !== 0) return { error: diff.error ?? diff.stderr }
        const [base, baseTree, ...changes] = diff.stdout.trim().split('\n') as string[]
        if (changes.length === 0 || changes.length > 100) return { error: `${changes.length} files changed, expected 1 to 100` }

        // A pull request needs a branch the user can write to: the repo itself, or their fork of it
        const { data: original } = await github.get(`/repos/${repo}`)
        let target = repo
        if (!original.permissions?.push) {
            target = (await github.post(`/repos/${repo}/forks`)).data.full_name
            await new Promise((done)=> setTimeout(done, 5000)) // a new fork needs a moment
        }

        // Commit the files to the new branch
        const tree = []
        for (const change of changes) {
            const [info, path] = change.split('\t')
            const [, mode, , sha] = info.split(' ')
            if (mode === '000000') { tree.push({ path, mode: '100644', type: 'blob', sha: null }); continue } // deleted
            const file = await run(sandboxId, `cd app && git cat-file blob ${sha} | base64 -w0`)
            const { data: blob } = await github.post(`/repos/${target}/git/blobs`, { content: file.stdout, encoding: 'base64' })
            tree.push({ path, mode, type: 'blob', sha: blob.sha })
        }
        const { data: newTree } = await github.post(`/repos/${target}/git/trees`, { base_tree: baseTree, tree })
        const { data: commit } = await github.post(`/repos/${target}/git/commits`, { message: title, tree: newTree.sha, parents: [base] })
        await github.post(`/repos/${target}/git/refs`, { ref: `refs/heads/${branch}`, sha: commit.sha })

        const { data: pr } = await github.post(`/repos/${repo}/pulls`, { title, body, head: `${target.split('/')[0]}:${branch}`, base: original.default_branch })
        return { prLink: pr.html_url as string, branch }
    }catch(error:any){return {error: error.response?.data?.message ?? error.message}}
}
