import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const STOPWORDS = new Set([
  'a', 'an', 'and', 'are', 'as', 'at', 'be', 'by', 'for', 'from', 'has', 'he',
  'in', 'is', 'it', 'its', 'of', 'on', 'that', 'the', 'to', 'was', 'were',
  'will', 'with', 'what', 'how', 'when', 'where', 'which', 'who', 'why', 'can',
  'i', 'you', 'my', 'your', 'me', 'do', 'does', 'did', 'have', 'had', 'or', 'if'
])

export class RagRetriever {
  constructor() {
    this.documents = []
    this.chunks = []
    this.invertedIndex = new Map() // word -> Set of chunk ids
    this.chunkFrequencies = new Map() // chunkId -> Map(word -> count)
    this.isInitialized = false
  }

  initialize() {
    if (this.isInitialized) return
    const docPath = path.join(__dirname, 'documents', 'knowledge.json')
    if (!fs.existsSync(docPath)) {
      console.warn('RAG knowledge document not found at', docPath)
      return
    }

    const rawData = fs.readFileSync(docPath, 'utf8')
    this.documents = JSON.parse(rawData)
    this.buildIndex()
    this.isInitialized = true
  }

  tokenize(text) {
    if (!text) return []
    return text
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter(w => w.length > 2 && !STOPWORDS.has(w))
  }

  buildIndex() {
    this.chunks = []
    this.invertedIndex.clear()
    this.chunkFrequencies.clear()

    let chunkId = 0
    for (const doc of this.documents) {
      // Split into logical semantic units (paragraphs or full content)
      const sentences = doc.content.match(/[^.!?]+[.!?]+/g) || [doc.content]
      
      // Store full document chunk + summary
      const chunk = {
        id: chunkId,
        docId: doc.id,
        source: doc.source,
        title: doc.title,
        reference: doc.reference,
        date: doc.date,
        officialUrl: doc.officialUrl,
        topics: doc.topics,
        content: doc.content
      }
      this.chunks.push(chunk)

      // Index tokens from title, topics and content
      const searchableText = `${doc.title} ${doc.topics.join(' ')} ${doc.content}`
      const tokens = this.tokenize(searchableText)
      const freqMap = new Map()

      for (const token of tokens) {
        freqMap.set(token, (freqMap.get(token) || 0) + 1)
        if (!this.invertedIndex.has(token)) {
          this.invertedIndex.set(token, new Set())
        }
        this.invertedIndex.get(token).add(chunkId)
      }

      this.chunkFrequencies.set(chunkId, freqMap)
      chunkId++
    }
  }

  search(query, topK = 3) {
    this.initialize()
    if (!query || !query.trim()) {
      return { matches: [], isGrounded: false, notice: 'Query is empty' }
    }

    const queryTokens = this.tokenize(query)
    if (queryTokens.length === 0) {
      return {
        matches: [],
        isGrounded: false,
        notice: 'No search terms could be extracted from your query.'
      }
    }

    const totalChunks = this.chunks.length
    const scores = new Map()

    for (const token of queryTokens) {
      const matchingChunkIds = this.invertedIndex.get(token)
      if (!matchingChunkIds) continue

      // IDF calculation
      const idf = Math.log(1 + (totalChunks - matchingChunkIds.size + 0.5) / (matchingChunkIds.size + 0.5))

      for (const chunkId of matchingChunkIds) {
        const chunk = this.chunks[chunkId]
        const tf = this.chunkFrequencies.get(chunkId)?.get(token) || 0
        
        // Boost if token is in title or topics
        let boost = 1.0
        if (chunk.title.toLowerCase().includes(token)) boost += 1.5
        if (chunk.topics.some(t => t.toLowerCase().includes(token))) boost += 1.2

        const bm25Score = idf * ((tf * 2.2) / (tf + 1.2)) * boost
        scores.set(chunkId, (scores.get(chunkId) || 0) + bm25Score)
      }
    }

    // Exact phrase boosting
    const lowerQuery = query.toLowerCase()
    for (const [chunkId, score] of scores.entries()) {
      const chunk = this.chunks[chunkId]
      if (chunk.content.toLowerCase().includes(lowerQuery) || chunk.title.toLowerCase().includes(lowerQuery)) {
        scores.set(chunkId, score + 4.0)
      }
    }

    // Sort descending by score
    const sorted = Array.from(scores.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, topK)

    const matches = sorted.map(([chunkId, score]) => ({
      ...this.chunks[chunkId],
      relevanceScore: Math.round(score * 100) / 100
    }))

    const highestScore = matches[0]?.relevanceScore || 0
    const isGrounded = highestScore >= 1.0 // threshold for authentic relevance

    return {
      matches,
      isGrounded,
      queryTokens,
      highestScore
    }
  }

  // Answer formatting with citations
  generateGroundedResponse(query) {
    const searchResult = this.search(query, 2)
    
    if (!searchResult.isGrounded || searchResult.matches.length === 0) {
      return {
        answer: "I could not find a confirmed official guideline on this specific question in the local verified Indian financial safety database (covering RBI, SEBI, NPCI, I4C, and CERT-In). To protect your money, please consult official regulator portals directly (rbi.org.in, sebi.gov.in, or cybercrime.gov.in) or call the 1930 helpline for cyber fraud assistance.",
        isGrounded: false,
        sources: [],
        confidenceNote: "No sufficiently grounded official circular was found matching your query."
      }
    }

    const primaryMatch = searchResult.matches[0]
    const secondaryMatch = searchResult.matches[1]

    let answer = `According to official guidance from **${primaryMatch.source}** (*${primaryMatch.title}*):\n\n${primaryMatch.content}`
    
    if (secondaryMatch && secondaryMatch.relevanceScore > 2.0 && secondaryMatch.docId !== primaryMatch.docId) {
      answer += `\n\nAdditionally, **${secondaryMatch.source}** notes:\n${secondaryMatch.content}`
    }

    const sources = searchResult.matches.map(m => ({
      id: m.docId,
      source: m.source,
      title: m.title,
      reference: m.reference,
      date: m.date,
      officialUrl: m.officialUrl,
      relevanceScore: m.relevanceScore
    }))

    return {
      answer,
      isGrounded: true,
      sources,
      confidenceNote: `Verified against official documentation from ${primaryMatch.source}.`
    }
  }
}

export const ragRetriever = new RagRetriever()
