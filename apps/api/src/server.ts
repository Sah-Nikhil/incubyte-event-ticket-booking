import app from './runtime.ts'

const port = Number(process.env.PORT || 4000)
app.listen(port, () => console.info('Turnstile API listening on port ' + port))
