// code when openAI API key is used

// import OpenAI from 'openai'

// if (!process.env.OPENAI_API_KEY) {
//   throw new Error('OPENAI_API_KEY is not set in .env')
// }

// export const openai = new OpenAI({
//   apiKey: process.env.OPENAI_API_KEY
// })


// code when API key is not used
import OpenAI from 'openai'

export const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY || 'placeholder'
})

if (!process.env.OPENAI_API_KEY) {
  console.warn('⚠️  OPENAI_API_KEY not set — AI features will use fallback mode')
}