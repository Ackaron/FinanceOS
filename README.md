# 🚀 FinanceOS: Personal Financial Intelligence System (Next.js Edition)

FinanceOS — это монолитная локальная экосистема для жесткого контроля ликвидности и достижения динамических целей. Приложение использует инженерный подход к капиталу и построено на современном Fullstack-стеке.

## 🛠 Технологический стек (Next.js App Router)
* **Framework:** Next.js 14+ (React, Server Components, Server Actions)
* **Language:** TypeScript
* **Styling:** Tailwind CSS + Lucide React (Cyberpunk UI)
* **Database:** SQLite (локальный файл `financeos.db` для максимальной портативности)
* **ORM:** Prisma (или Drizzle) для строгой типизации БД
* **AI Layer:** Локальные LLM (DeepSeek / Qwen) через Ollama API для NLP-терминала.

## 🏗 Ключевые концепции
1.  **Net Liquidity (Чисто Свободно):** Абсолютный баланс минус обязательства и зарезервированные цели.
2.  **Hierarchical Categories:** Древовидная структура трат с автоматической агрегацией статистики (День/Неделя/Месяц).
3.  **NLP Terminal:** Строка ввода на естественном языке, использующая локальную LLM для маппинга сложных транзакций на категории.
4.  **Zero-Point Start:** Встроенный Setup Wizard. Если база пуста, система заставит создать первый депозитарий, предотвращая ошибки пустой базы.

## 📂 Структура проекта
```text
/financeos
├── /app                  # Next.js App Router
│   ├── /api              # API Routes (AI proxy, Exports)
│   ├── /categories       # Страница "Управление категориями"
│   ├── /goals            # Страница "Дерево целей"
│   ├── layout.tsx        # Глобальный Sidebar и провайдеры
│   └── page.tsx          # Главный Дашборд
├── /components           # UI компоненты
│   ├── /dashboard        # LiquidityCard, GoalsGrid
│   ├── /terminal         # NLP Command Input
│   └── /ui               # Базовые элементы (кнопки, модалки)
├── /lib                  # Server Actions и утилиты
│   ├── /actions          # CRUD операции для БД (transactions, categories)
│   ├── /ai               # Интеграция с Ollama
│   └── /db               # Конфигурация Prisma/SQLite
├── /prisma               # Схемы базы данных
└── /public               # Статика