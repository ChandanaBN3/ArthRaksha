import { ragRetriever } from '../rag/retriever.js'

export class KnowledgeRetrievalAgent {
  constructor() {
    this.name = 'Knowledge Retrieval Agent'
  }

  ask(question) {
    if (!question || !question.trim()) {
      return {
        answer: 'Please enter a question regarding financial safety, UPI guidelines, fraud recovery, or banking regulations.',
        isGrounded: false,
        sources: []
      }
    }

    const result = ragRetriever.generateGroundedResponse(question)
    return {
      query: question,
      answer: result.answer,
      isGrounded: result.isGrounded,
      sources: result.sources,
      confidenceNote: result.confidenceNote
    }
  }
}

export const ragAgent = new KnowledgeRetrievalAgent()
