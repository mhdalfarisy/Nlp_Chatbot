// Daftar pustaka. Judul, tahun, dan DOI sudah dicocokkan dengan Crossref dan OpenAlex.

export const DOMAIN_REFS = [
  ['Pothina, R., & Ganguli, R. (2022). The importance of specific phrases in automatically classifying mine accident narratives using natural language processing. Knowledge, 2(3), 365–387.', 'https://doi.org/10.3390/knowledge2030021'],
  ['Ricketts, J., dkk. (2023). A scoping literature review of natural language processing application to safety occurrence reports. Safety, 9(2), 22.', 'https://doi.org/10.3390/safety9020022'],
  ['Iaroshev, I., dkk. (2024). Evaluating retrieval-augmented generation models for financial report question and answering. Applied Sciences, 14(20), 9318.', 'https://doi.org/10.3390/app14209318'],
  ['Elcholiqi, A., & Musdholifah, A. (2020). Chatbot in Bahasa Indonesia using NLP to provide banking information. IJCCS (Indonesian Journal of Computing and Cybernetics Systems), 14(1), 91–102.', 'https://doi.org/10.22146/ijccs.41289'],
  ['Alruqi, T. N., & Alzahrani, S. M. (2023). Evaluation of an Arabic chatbot based on extractive question-answering transfer learning and language transformers. AI, 4(3), 667–691.', 'https://doi.org/10.3390/ai4030035'],
  ['Koto, F., Lau, J. H., & Baldwin, T. (2020). Liputan6: A large-scale Indonesian dataset for text summarization. Proceedings of AACL-IJCNLP, 598–608.', 'https://doi.org/10.18653/v1/2020.aacl-main.60'],
  ['Wilie, B., dkk. (2020). IndoNLU: Benchmark and resources for evaluating Indonesian natural language understanding. Proceedings of AACL-IJCNLP, 843–857.', 'https://doi.org/10.18653/v1/2020.aacl-main.85'],
]
export const METHOD_REFS = [
  ['Kudo, T., & Richardson, J. (2018). SentencePiece: A simple and language independent subword tokenizer and detokenizer for neural text processing. Proceedings of EMNLP, 66–71.', 'https://doi.org/10.18653/v1/d18-2012'],
  ['Vaswani, A., dkk. (2017). Attention is all you need. Advances in Neural Information Processing Systems, 30.', 'https://doi.org/10.48550/arxiv.1706.03762'],
  ['Devlin, J., dkk. (2019). BERT: Pre-training of deep bidirectional transformers for language understanding. Proceedings of NAACL-HLT, 4171–4186.', 'https://doi.org/10.18653/v1/n19-1423'],
  ['Conneau, A., dkk. (2020). Unsupervised cross-lingual representation learning at scale. Proceedings of ACL, 8440–8451.', 'https://doi.org/10.18653/v1/2020.acl-main.747'],
  ['Reimers, N., & Gurevych, I. (2019). Sentence-BERT: Sentence embeddings using Siamese BERT-networks. Proceedings of EMNLP-IJCNLP.', 'https://doi.org/10.18653/v1/d19-1410'],
  ['Reimers, N., & Gurevych, I. (2020). Making monolingual sentence embeddings multilingual using knowledge distillation. Proceedings of EMNLP, 4512–4525.', 'https://doi.org/10.18653/v1/2020.emnlp-main.365'],
  ['Karpukhin, V., dkk. (2020). Dense passage retrieval for open-domain question answering. Proceedings of EMNLP, 6769–6781.', 'https://doi.org/10.18653/v1/2020.emnlp-main.550'],
  ['Lewis, P., dkk. (2020). Retrieval-augmented generation for knowledge-intensive NLP tasks. Advances in Neural Information Processing Systems, 33, 9459–9474.', 'https://doi.org/10.48550/arxiv.2005.11401'],
  ['Rajpurkar, P., Jia, R., & Liang, P. (2018). Know what you don’t know: Unanswerable questions for SQuAD. Proceedings of ACL, 784–789.', 'https://doi.org/10.18653/v1/p18-2124'],
  ['Yin, W., Hay, J., & Roth, D. (2019). Benchmarking zero-shot text classification: Datasets, evaluation and entailment approach. Proceedings of EMNLP-IJCNLP.', 'https://doi.org/10.18653/v1/d19-1404'],
  ['Rothe, S., Narayan, S., & Severyn, A. (2020). Leveraging pre-trained checkpoints for sequence generation tasks. Transactions of the Association for Computational Linguistics, 8, 264–280.', 'https://doi.org/10.1162/tacl_a_00313'],
  ['Tiedemann, J., & Thottingal, S. (2020). OPUS-MT: Building open translation services for the world. Proceedings of EAMT, 479–480.', 'https://aclanthology.org/2020.eamt-1.61/'],
  ['Dinu, G., dkk. (2019). Training neural machine translation to apply terminology constraints. Proceedings of ACL, 3063–3068.', 'https://doi.org/10.18653/v1/p19-1294'],
  ['Lin, C.-Y. (2004). ROUGE: A package for automatic evaluation of summaries. Text Summarization Branches Out, 74–81.', 'https://aclanthology.org/W04-1013/'],
]

export const Refs = {
  props: { title: String, items: Array },
  template: '<details class="card sources"><summary>{{ title }} ({{ items.length }})</summary><ul><li v-for="r in items" :key="r[0]">{{ r[0] }} <a :href="r[1]" target="_blank" rel="noopener">Buka sumber</a></li></ul><slot/></details>',
}
