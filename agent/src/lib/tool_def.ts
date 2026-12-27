export const tools = [
    {
        type: 'function' as const,
        name: 'list_files',
        description: 'List files and folders in a project folder.',
        parameters: {
            type: 'object',
            properties: {
                path: { type: 'string', description: 'Folder relative to the project root, e.g. "src". Use "" for the root.' },
            },
            required: ['path'],
            additionalProperties: false,
        },
        strict: true,
    },
    {
        type: 'function' as const,
        name: 'read_file',
        description: 'Read the contents of a file.',
        parameters: {
            type: 'object',
            properties: {
                path: { type: 'string', description: 'File path relative to the project root, e.g. "src/App.tsx".' },
            },
            required: ['path'],
            additionalProperties: false,
        },
        strict: true,
    },
    {
        type: 'function' as const,
        name: 'write_file',
        description: 'Create or overwrite a file with the complete new content. Missing folders are created automatically.',
        parameters: {
            type: 'object',
            properties: {
                path: { type: 'string', description: 'File path relative to the project root, e.g. "src/components/Navbar.tsx".' },
                content: { type: 'string', description: 'The complete file content.' },
            },
            required: ['path', 'content'],
            additionalProperties: false,
        },
        strict: true,
    },
    {
        type: 'function' as const,
        name: 'run_command',
        description: 'Run a shell command in the sandbox and get its exit code, stdout and stderr. Use it for git clone, searching code, installing packages and running tests. Every call starts in /home/user, so begin with "cd app && " to work inside the project. Commands are stopped after 4 minutes.',
        parameters: {
            type: 'object',
            properties: {
                command: { type: 'string', description: 'The shell command, e.g. "cd app && npm test".' },
            },
            required: ['command'],
            additionalProperties: false,
        },
        strict: true,
    },
    {
        type: 'function' as const,
        name: 'fetchIssue',
        description: 'Fetch a GitHub issue. Returns its title, state (open or closed), whether it is resolved, why it was closed, labels, description and comments.',
        parameters: {
            type: 'object',
            properties: {
                repo: { type: 'string', description: 'Repository as "owner/name", e.g. "Vaibhav-Rathi/Todo".' },
                issue_number: { type: 'integer', description: 'Issue number, e.g. 5.' },
            },
            required: ['repo', 'issue_number'],
            additionalProperties: false,
        },
        strict: true,
    },
    {
        type: 'function' as const,
        name: 'createPR',
        description: 'Open a pull request with all your changes. Call it once, after your work is tested. Returns the pull request link and branch.',
        parameters: {
            type: 'object',
            properties: {
                title: { type: 'string', description: 'Short pull request title. Also used as the commit message.' },
                body: { type: 'string', description: 'What was wrong, what you changed, and which tests you ran with their results.' },
            },
            required: ['title', 'body'],
            additionalProperties: false,
        },
        strict: true,
    },
]
