import { useEffect, useState, type FormEvent } from 'react'
import {
  BrowserRouter,
  Link,
  Navigate,
  Route,
  Routes,
  useNavigate,
  useParams,
  useSearchParams,
} from 'react-router-dom'
import {
  ChefHat,
  Clock3,
  Heart,
  Home,
  Library,
  LogOut,
  Menu,
  Plus,
  Search,
  Settings,
  ShoppingBasket,
  Sparkles,
  Trash2,
  UserRound,
  X,
} from 'lucide-react'
import { api } from './api'
import { AuthProvider, useAuth } from './context/AuthContext'
import type { Collection, Ingredient, MatchResult, Recipe } from './types'
import './App.css'

const fallbackImage =
  '/fallback-food.svg'

function getRecipeImage(image: string | undefined, title: string): string {
  const dish = title.toLowerCase()
  if (dish.includes('egg') || dish.includes('omelette') || dish.includes('breakfast')) {
    return 'https://images.unsplash.com/photo-1525351484163-7529414344d8?auto=format&fit=crop&w=900&h=600&q=85'
  }
  if (dish.includes('chicken')) {
    return 'https://images.unsplash.com/photo-1532550907401-a500c9a57435?auto=format&fit=crop&w=900&h=600&q=85'
  }
  if (dish.includes('pasta') || dish.includes('spaghetti')) {
    return 'https://images.unsplash.com/photo-1473093295043-cdd812d0e601?auto=format&fit=crop&w=900&h=600&q=85'
  }
  if (dish.includes('rice') || dish.includes('bowl')) {
    return 'https://images.unsplash.com/photo-1512058564366-18510be2db19?auto=format&fit=crop&w=900&h=600&q=85'
  }
  if (dish.includes('potato')) {
    return 'https://images.unsplash.com/photo-1518977676601-b53f82aba655?auto=format&fit=crop&w=900&h=600&q=85'
  }
  if (dish.includes('beef') || dish.includes('steak')) {
    return 'https://images.unsplash.com/photo-1546964124-0cce460f38ef?auto=format&fit=crop&w=900&h=600&q=85'
  }
  if (dish.includes('lentil')) {
    return 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=900&h=600&q=85'
  }
  if (dish.includes('chickpea') || dish.includes('falafel') || dish.includes('hummus')) {
    return 'https://images.unsplash.com/photo-1574484284002-952d92456975?auto=format&fit=crop&w=900&h=600&q=85'
  }
  if (dish.includes('spinach') || dish.includes('salad') || dish.includes('avocado')) {
    return 'https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=900&h=600&q=85'
  }
  if (dish.includes('tomato') || dish.includes('soup')) {
    return 'https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=900&h=600&q=85'
  }
  if (!image) return fallbackImage
  if (image.startsWith('/images/dishes/')) return fallbackImage
  if (image.startsWith('/uploads/')) {
    const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000'
    return `${apiUrl}${image}`
  }
  return image
}

function RecipeImage({ recipe, className }: { recipe: Recipe; className?: string }) {
  return (
    <img
      className={className}
      src={getRecipeImage(recipe.image, recipe.title)}
      alt={recipe.title}
      loading="lazy"
      decoding="async"
      onError={(event) => {
        event.currentTarget.onerror = null
        event.currentTarget.src = fallbackImage
      }}
    />
  )
}

function Protected({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth()
  if (loading) return <div className="loading-page"><span className="spinner" /></div>
  if (!user) return <Navigate to="/login" replace />
  return <>{children}</>
}

function Shell({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth()
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()
  const logoutNow = () => {
    logout()
    navigate('/')
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <button className="icon-button menu-button" onClick={() => setOpen(!open)} aria-label="Open navigation">
          {open ? <X /> : <Menu />}
        </button>
        <Link className="brand" to="/">
          <span className="brand-mark"><ChefHat /></span>
          <span>RecipeHub</span>
        </Link>
        {user ? (
          <div className="topbar-user">
            <Link className="avatar" to="/profile" aria-label="Profile">{user.name.charAt(0).toUpperCase()}</Link>
            <button className="icon-button" onClick={logoutNow} aria-label="Log out"><LogOut /></button>
          </div>
        ) : (
          <Link className="button small" to="/login">Sign in</Link>
        )}
      </header>
      <aside className={open ? 'sidebar open' : 'sidebar'}>
        <nav aria-label="Main navigation">
          <Link to="/" onClick={() => setOpen(false)}><Home /><span>Dashboard</span></Link>
          <Link to="/search" onClick={() => setOpen(false)}><Search /><span>Search</span></Link>
          <Link to="/build" onClick={() => setOpen(false)}><Sparkles /><span>Recipe Builder</span></Link>
          <Link to="/favourites" onClick={() => setOpen(false)}><Heart /><span>Favourites</span></Link>
          <Link to="/pantry" onClick={() => setOpen(false)}><ShoppingBasket /><span>Pantry</span></Link>
        </nav>
        <div className="sidebar-footer">
          <Link to="/profile" onClick={() => setOpen(false)}><Settings /><span>Profile</span></Link>
        </div>
      </aside>
      <main className="main-content">{children}</main>
      <nav className="bottom-nav" aria-label="Quick navigation">
        <Link to="/"><Home /><span>Home</span></Link>
        <Link to="/search"><Search /><span>Search</span></Link>
        <Link to="/build"><Sparkles /><span>Build</span></Link>
        <Link to="/favourites"><Heart /><span>Saved</span></Link>
        <Link to="/profile"><UserRound /><span>Profile</span></Link>
      </nav>
    </div>
  )
}

function RecipeCard({ match, onFavourite }: { match: MatchResult; onFavourite?: (id: string) => void }) {
  const { user } = useAuth()
  return (
    <article className="recipe-card">
      <Link className="recipe-image" to={`/recipes/${match.recipe._id}`}>
        <RecipeImage recipe={match.recipe} />
        {match.matchPercentage > 0 && (
          <span className="match-badge">{match.matchPercentage}% match</span>
        )}
      </Link>
      <div className="recipe-card-body">
        <div className="recipe-meta">
          <span><Clock3 /> {match.recipe.cookingTime} min</span>
          <span>{match.recipe.difficulty}</span>
        </div>
        <Link to={`/recipes/${match.recipe._id}`}><h3>{match.recipe.title}</h3></Link>
        {match.missingIngredients.length > 0 ? (
          <p className="missing">Missing: {match.missingIngredients.slice(0, 3).join(', ')}</p>
        ) : (
          <p className="all-have">You have everything!</p>
        )}
        {user && onFavourite && (
          <button className="card-favourite" onClick={() => onFavourite(match.recipe._id)} aria-label="Save favourite">
            <Heart />
          </button>
        )}
      </div>
    </article>
  )
}

function Dashboard() {
  const [matches, setMatches] = useState<MatchResult[]>([])
  const [loading, setLoading] = useState(true)
  const { user } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    api.get<{ matches: MatchResult[] }>('/api/recipes/search')
      .then(({ data }) => setMatches(data.matches.slice(0, 8)))
      .finally(() => setLoading(false))
  }, [])

  const saveFavourite = async (id: string) => {
    if (!user) { navigate('/login'); return }
    await api.post(`/api/favourites/${id}`)
  }

  return (
    <div className="page">
      <section className="welcome">
        <div>
          <p className="eyebrow">GOOD AFTERNOON</p>
          <h1>{user ? `Welcome back, ${user.name.split(' ')[0]}!` : 'What will you cook today?'}</h1>
          <p>Turn the ingredients you have into something delicious.</p>
        </div>
        <Link className="button" to="/build"><Sparkles /> Build a recipe</Link>
      </section>

      <section className="quick-actions">
        <Link to="/search" className="action-card green">
          <span><Search /></span><div><strong>Find recipes</strong><small>Search from your ingredients</small></div>
        </Link>
        <Link to="/pantry" className="action-card orange">
          <span><ShoppingBasket /></span><div><strong>Update pantry</strong><small>{user?.pantry?.length ?? 0} items saved</small></div>
        </Link>
        <Link to="/build" className="action-card purple">
          <span><Sparkles /></span><div><strong>Create a dish</strong><small>Use the Recipe Builder</small></div>
        </Link>
      </section>

      <section className="section-heading">
        <div><p className="eyebrow">DISCOVER</p><h2>Popular recipes</h2></div>
        <Link to="/search">View all <span>→</span></Link>
      </section>
      {loading ? <div className="loading-row"><span className="spinner" /></div> : (
        <div className="recipe-grid">
          {matches.map((match) => <RecipeCard key={match.recipe._id} match={match} onFavourite={saveFavourite} />)}
        </div>
      )}
    </div>
  )
}

function SearchPage() {
  const [ingredients, setIngredients] = useState<string[]>([])
  const [input, setInput] = useState('')
  const [matches, setMatches] = useState<MatchResult[]>([])
  const [loading, setLoading] = useState(false)
  const [time, setTime] = useState('')
  const [difficulty, setDifficulty] = useState('')
  const [mealType, setMealType] = useState('')
  const [diet, setDiet] = useState('')
  const { user } = useAuth()
  const navigate = useNavigate()
  const quick = ['Egg', 'Tomato', 'Onion', 'Chicken', 'Rice', 'Potato', 'Spinach', 'Pasta']

  useEffect(() => {
    if (user?.pantry?.length) setIngredients(user.pantry.map((item) => item.name))
  }, [user])

  const runSearch = async (event?: FormEvent) => {
    event?.preventDefault()
    setLoading(true)
    try {
      const { data } = await api.get<{ matches: MatchResult[] }>('/api/recipes/search', {
        params: {
          ingredients: ingredients.join(','),
          ...(time ? { time } : {}),
          ...(difficulty ? { difficulty } : {}),
          ...(mealType ? { mealType } : {}),
          ...(diet ? { diet } : {}),
        },
      })
      setMatches(data.matches)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { void runSearch() }, [])

  const addIngredient = (name: string) => {
    const clean = name.trim()
    if (clean && !ingredients.includes(clean)) setIngredients([...ingredients, clean])
  }

  const saveFavourite = async (id: string) => {
    if (!user) { navigate('/login'); return }
    await api.post(`/api/favourites/${id}`)
  }

  return (
    <div className="page">
      <div className="page-heading"><p className="eyebrow">INGREDIENT SEARCH</p><h1>What do you have?</h1></div>
      <form className="search-panel" onSubmit={runSearch}>
        <div className="ingredient-input">
          <Search />
          <input value={input} onChange={(event) => setInput(event.target.value)} placeholder="Type an ingredient..." />
          <button type="button" className="icon-button" onClick={() => { addIngredient(input); setInput('') }} aria-label="Add ingredient"><Plus /></button>
        </div>
        {ingredients.length > 0 && (
          <div className="tag-list">
            {ingredients.map((item) => (
              <button type="button" className="tag" key={item} onClick={() => setIngredients(ingredients.filter((value) => value !== item))}>
                {item} <X />
              </button>
            ))}
          </div>
        )}
        <div className="quick-picks"><span>Quick add</span>{quick.map((item) => <button type="button" key={item} onClick={() => addIngredient(item)}>{item}</button>)}</div>
        <div className="filters">
          <label>Cooking time<select value={time} onChange={(event) => setTime(event.target.value)}><option value="">Any time</option><option value="20">20 min or less</option><option value="30">30 min or less</option><option value="45">45 min or less</option></select></label>
          <label>Difficulty<select value={difficulty} onChange={(event) => setDifficulty(event.target.value)}><option value="">Any difficulty</option><option value="Easy">Easy</option><option value="Medium">Medium</option><option value="Hard">Hard</option></select></label>
          <label>Meal type<select value={mealType} onChange={(event) => setMealType(event.target.value)}><option value="">Any meal</option><option>Breakfast</option><option>Lunch</option><option>Dinner</option><option>Snack</option><option>Dessert</option></select></label>
          <label>Diet<select value={diet} onChange={(event) => setDiet(event.target.value)}><option value="">Any diet</option><option value="vegetarian">Vegetarian</option><option value="balanced">Balanced</option></select></label>
          <button className="button" type="submit">Find recipes</button>
        </div>
      </form>
      <div className="results-heading"><h2>{matches.length} recipes found</h2>{loading && <span className="spinner small-spinner" />}</div>
      <div className="recipe-grid">
        {matches.map((match) => <RecipeCard key={match.recipe._id} match={match} onFavourite={saveFavourite} />)}
      </div>
    </div>
  )
}

function BuilderPage() {
  const [searchParams] = useSearchParams()
  const editId = searchParams.get('edit')
  const [ingredients, setIngredients] = useState<Ingredient[]>([])
  const [name, setName] = useState('')
  const [quantity, setQuantity] = useState('')
  const [mealType, setMealType] = useState('Lunch')
  const [time, setTime] = useState(30)
  const [draft, setDraft] = useState<Recipe | null>(null)
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [photoFile, setPhotoFile] = useState<File | null>(null)
  const [photoPreview, setPhotoPreview] = useState('')
  const { user } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    if (!editId) return
    api.get<{ recipe: Recipe }>(`/api/recipes/${editId}`)
      .then(({ data }) => {
        const recipe = data.recipe
        setDraft(recipe)
        setIngredients(recipe.ingredients)
        setMealType(recipe.mealType)
        setTime(recipe.cookingTime)
        setPhotoPreview(recipe.image ? getRecipeImage(recipe.image, recipe.title) : '')
        setMessage('Editing saved recipe')
      })
      .catch((caught) => setError(caught instanceof Error ? caught.message : 'Unable to load recipe'))
  }, [editId])

  const addIngredient = (event: FormEvent) => {
    event.preventDefault()
    if (!name.trim() || !quantity.trim()) return
    setIngredients([...ingredients, { name: name.trim(), quantity: quantity.trim() }])
    setName('')
    setQuantity('')
  }

  const createRecipe = async () => {
    setLoading(true)
    setMessage('')
    setError('')
    try {
      const { data } = await api.post('/api/recipes/build', {
        ingredients,
        mealType,
        cookingTime: time,
        difficulty: draft?.difficulty ?? 'Easy',
      })
      setDraft({
        ...data.draft,
        cookingTime: time,
        image: data.draft.image ?? '',
      })
      setMessage('Recipe created')
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Unable to create recipe')
    } finally { setLoading(false) }
  }

  const saveDraft = async () => {
    if (!user) { navigate('/login'); return }
    if (!draft) return
    setLoading(true)
    setError('')
    try {
      let image = draft.image ?? ''
      if (photoFile) {
        const form = new FormData()
        form.append('image', photoFile)
        const upload = await api.post('/api/recipes/upload', form)
        image = upload.data.image
      }
      const payload = { ...draft, ingredients, image }
      if (editId) {
        await api.put(`/api/recipes/${editId}`, payload)
        setMessage('Recipe changes saved')
      } else {
        await api.post('/api/recipes', payload)
        setMessage('Recipe saved to My Recipes')
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Unable to save recipe')
    } finally { setLoading(false) }
  }

  return (
    <div className="page builder-page">
      <div className="page-heading"><p className="eyebrow">RECIPE BUILDER</p><h1>Create something new</h1></div>
      <div className="builder-layout">
        <section className="builder-form panel">
          <h2>Add ingredients</h2>
          <form onSubmit={addIngredient} className="ingredient-builder">
            <input value={name} onChange={(event) => setName(event.target.value)} placeholder="Ingredient" />
            <input value={quantity} onChange={(event) => setQuantity(event.target.value)} placeholder="Quantity" />
            <button className="icon-button" type="submit" aria-label="Add ingredient"><Plus /></button>
          </form>
          <div className="builder-tags">
            {ingredients.map((item, index) => (
              <div className="builder-tag" key={`${item.name}-${index}`}>
                <span><strong>{item.quantity}</strong> {item.name}</span>
                <button onClick={() => setIngredients(ingredients.filter((_, itemIndex) => itemIndex !== index))} aria-label="Remove ingredient"><X /></button>
              </div>
            ))}
          </div>
          {ingredients.length === 0 && <p className="empty-hint">Add at least one ingredient to begin.</p>}
          <div className="builder-options">
            <label>Meal type<select value={mealType} onChange={(event) => setMealType(event.target.value)}><option>Breakfast</option><option>Lunch</option><option>Dinner</option><option>Snack</option><option>Dessert</option></select></label>
            <label>Cooking time<input type="number" min="5" max="180" value={time} onChange={(event) => setTime(Number(event.target.value))} /></label>
          </div>
          <div className="builder-actions">
            <button className="button secondary" onClick={() => { setIngredients([]); setDraft(null); setMessage(''); setError(''); setPhotoFile(null); setPhotoPreview('') }}>Clear all</button>
            <button className="button" disabled={!ingredients.length || loading} onClick={createRecipe}>{loading ? 'Creating...' : 'Create recipe'}</button>
          </div>
        </section>
        <section className="draft-panel panel">
          {!draft ? (
            <div className="draft-empty"><span><Sparkles /></span><h2>Your recipe will appear here</h2><p>Add ingredients and choose Create recipe.</p></div>
          ) : (
            <div className="draft">
              <div className="draft-status">{message}</div>
              {error && <div className="form-error">{error}</div>}
              <input className="draft-title" value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} />
              <textarea value={draft.description} onChange={(event) => setDraft({ ...draft, description: event.target.value })} />
              <div className="draft-options">
                <label>Cooking time <input type="number" min="1" max="1440" value={draft.cookingTime} onChange={(event) => setDraft({ ...draft, cookingTime: Number(event.target.value) })} /></label>
                <label>Difficulty <select value={draft.difficulty} onChange={(event) => setDraft({ ...draft, difficulty: event.target.value as Recipe['difficulty'] })}><option>Easy</option><option>Medium</option><option>Hard</option></select></label>
                <label>Meal type <select value={draft.mealType} onChange={(event) => setDraft({ ...draft, mealType: event.target.value as Recipe['mealType'] })}><option>Breakfast</option><option>Lunch</option><option>Dinner</option><option>Snack</option><option>Dessert</option></select></label>
              </div>
              <div className="photo-editor">
                <label htmlFor="recipe-photo">Recipe photo</label>
                {(photoPreview || draft.image) && (
                  <img src={photoPreview || getRecipeImage(draft.image, draft.title)} alt="Recipe preview" />
                )}
                <input
                  id="recipe-photo"
                  type="file"
                  accept="image/jpeg,image/png"
                  onChange={(event) => {
                    const file = event.target.files?.[0] ?? null
                    setPhotoFile(file)
                    setPhotoPreview(file ? URL.createObjectURL(file) : '')
                  }}
                />
              </div>
              <h3>Ingredients</h3>
              <div className="draft-ingredients">
                {draft.ingredients.map((item, index) => (
                  <div key={index}>
                    <input value={item.quantity} aria-label={`Quantity for ${item.name}`} onChange={(event) => {
                      const updated = draft.ingredients.map((value, itemIndex) => itemIndex === index ? { ...value, quantity: event.target.value } : value)
                      setDraft({ ...draft, ingredients: updated })
                      setIngredients(updated)
                    }} />
                    <input value={item.name} aria-label={`Ingredient ${index + 1}`} onChange={(event) => {
                      const updated = draft.ingredients.map((value, itemIndex) => itemIndex === index ? { ...value, name: event.target.value } : value)
                      setDraft({ ...draft, ingredients: updated })
                      setIngredients(updated)
                    }} />
                    <button type="button" onClick={() => {
                      const updated = draft.ingredients.filter((_, itemIndex) => itemIndex !== index)
                      setDraft({ ...draft, ingredients: updated })
                      setIngredients(updated)
                    }} aria-label={`Remove ${item.name}`}><X /></button>
                  </div>
                ))}
              </div>
              <h3>Steps</h3>
              <ol className="editable-steps">{draft.steps.map((step, index) => (
                <li key={index}>
                  <textarea value={step} onChange={(event) => setDraft({ ...draft, steps: draft.steps.map((value, stepIndex) => stepIndex === index ? event.target.value : value) })} />
                  <button type="button" onClick={() => setDraft({ ...draft, steps: draft.steps.filter((_, stepIndex) => stepIndex !== index) })} aria-label={`Remove step ${index + 1}`}><Trash2 /></button>
                </li>
              ))}</ol>
              <button type="button" className="button secondary add-step" onClick={() => setDraft({ ...draft, steps: [...draft.steps, ''] })}><Plus /> Add step</button>
              <button className="button" onClick={saveDraft} disabled={loading || draft.steps.some((step) => !step.trim())}>{loading ? 'Saving...' : editId ? 'Save changes' : 'Save recipe'}</button>
            </div>
          )}
        </section>
      </div>
    </div>
  )
}

function RecipeDetailPage() {
  const { id } = useParams()
  const [recipe, setRecipe] = useState<Recipe | null>(null)
  const [saved, setSaved] = useState(false)
  const { user } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    api.get<{ recipe: Recipe }>(`/api/recipes/${id}`).then(({ data }) => setRecipe(data.recipe))
  }, [id])

  const toggleFavourite = async () => {
    if (!user) { navigate('/login'); return }
    if (saved) await api.delete(`/api/favourites/${id}`)
    else await api.post(`/api/favourites/${id}`)
    setSaved(!saved)
  }

  if (!recipe) return <div className="loading-page"><span className="spinner" /></div>
  return (
    <div className="page detail-page">
      <button className="back-button" onClick={() => navigate(-1)}>← Back</button>
      <div className="detail-hero">
        <RecipeImage recipe={recipe} />
        <div className="detail-summary">
          <p className="eyebrow">{recipe.mealType}</p>
          <h1>{recipe.title}</h1>
          <p>{recipe.description}</p>
          <div className="detail-meta"><span><Clock3 /> {recipe.cookingTime} minutes</span><span>{recipe.difficulty}</span></div>
          <button className={saved ? 'button secondary active-heart' : 'button'} onClick={toggleFavourite}><Heart /> {saved ? 'Saved' : 'Save favourite'}</button>
          {user && recipe.createdBy?.toString() === user.id && (
            <button className="button secondary edit-recipe" onClick={() => navigate(`/build?edit=${recipe._id}`)}>Edit recipe</button>
          )}
        </div>
      </div>
      <div className="detail-columns">
        <section className="panel"><h2>Ingredients</h2><ul className="ingredient-list">{recipe.ingredients.map((item, index) => <li key={index}><span>{item.quantity}</span><strong>{item.name}</strong></li>)}</ul></section>
        <section className="panel"><h2>Method</h2><ol className="method-list">{recipe.steps.map((step, index) => <li key={index}><span>{index + 1}</span><p>{step}</p></li>)}</ol></section>
      </div>
    </div>
  )
}

function FavouritesPage() {
  const [recipes, setRecipes] = useState<Recipe[]>([])
  const [loading, setLoading] = useState(true)
  const load = () => api.get<{ favourites: Recipe[] }>('/api/favourites').then(({ data }) => setRecipes(data.favourites)).finally(() => setLoading(false))
  useEffect(() => { void load() }, [])
  const remove = async (id: string) => {
    await api.delete(`/api/favourites/${id}`)
    setRecipes(recipes.filter((recipe) => recipe._id !== id))
  }
  return (
    <div className="page">
      <div className="page-heading"><p className="eyebrow">YOUR COOKBOOK</p><h1>Favourite recipes</h1></div>
      {loading ? <div className="loading-row"><span className="spinner" /></div> : recipes.length ? (
        <div className="recipe-grid">{recipes.map((recipe) => <RecipeCard key={recipe._id} match={{ recipe, matchPercentage: 100, matchedIngredients: [], missingIngredients: [] }} onFavourite={remove} />)}</div>
      ) : <div className="empty-state"><Heart /><h2>No favourites yet</h2><p>Save recipes to find them quickly here.</p><Link className="button" to="/search">Explore recipes</Link></div>}
    </div>
  )
}

function PantryPage() {
  const [items, setItems] = useState<Array<{ name: string }>>([])
  const [input, setInput] = useState('')
  const [message, setMessage] = useState('')
  const { refreshUser } = useAuth()
  useEffect(() => { api.get<{ pantry: Array<{ name: string }> }>('/api/pantry').then(({ data }) => setItems(data.pantry)) }, [])
  const save = async () => {
    await api.put('/api/pantry', { pantry: items })
    await refreshUser()
    setMessage('Pantry saved')
  }
  return (
    <div className="page">
      <div className="page-heading"><p className="eyebrow">YOUR INGREDIENTS</p><h1>Pantry</h1></div>
      <section className="panel pantry-panel">
        <form onSubmit={(event) => { event.preventDefault(); if (input.trim()) { setItems([...items, { name: input.trim() }]); setInput('') } }} className="pantry-form">
          <input value={input} onChange={(event) => setInput(event.target.value)} placeholder="Add an ingredient" />
          <button className="button" type="submit"><Plus /> Add</button>
        </form>
        {items.length ? (
          <div className="pantry-grid">{items.map((item, index) => <div className="pantry-item" key={`${item.name}-${index}`}><span>{item.name}</span><button onClick={() => setItems(items.filter((_, itemIndex) => itemIndex !== index))} aria-label={`Remove ${item.name}`}><Trash2 /></button></div>)}</div>
        ) : <div className="empty-hint">Your pantry is empty.</div>}
        <div className="save-row">{message && <span className="success-message">{message}</span>}<button className="button" onClick={save}>Save pantry</button></div>
      </section>
    </div>
  )
}

function AuthPage({ mode }: { mode: 'login' | 'register' }) {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const { login, register, user } = useAuth()
  const navigate = useNavigate()
  if (user) return <Navigate to="/" replace />

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setLoading(true)
    setError('')
    try {
      if (mode === 'login') await login(email, password)
      else await register(name, email, password)
      navigate('/')
    } catch (caught) { setError(caught instanceof Error ? caught.message : 'Unable to continue') }
    finally { setLoading(false) }
  }

  return (
    <div className="auth-page">
      <div className="auth-visual">
        <Link className="brand light" to="/"><span className="brand-mark"><ChefHat /></span><span>RecipeHub</span></Link>
        <div><p>Cook smarter</p><h1>Make every ingredient count.</h1></div>
      </div>
      <div className="auth-form-wrap">
        <form className="auth-form" onSubmit={submit}>
          <p className="eyebrow">{mode === 'login' ? 'WELCOME BACK' : 'CREATE ACCOUNT'}</p>
          <h1>{mode === 'login' ? 'Sign in to RecipeHub' : 'Join RecipeHub'}</h1>
          {mode === 'register' && <label>Full name<input value={name} onChange={(event) => setName(event.target.value)} required /></label>}
          <label>Email address<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required /></label>
          <label>Password<input type="password" value={password} onChange={(event) => setPassword(event.target.value)} minLength={8} required /></label>
          {error && <p className="form-error">{error}</p>}
          <button className="button" disabled={loading}>{loading ? 'Please wait...' : mode === 'login' ? 'Sign in' : 'Create account'}</button>
          <p className="auth-switch">{mode === 'login' ? 'New to RecipeHub?' : 'Already have an account?'} <Link to={mode === 'login' ? '/register' : '/login'}>{mode === 'login' ? 'Create account' : 'Sign in'}</Link></p>
        </form>
      </div>
    </div>
  )
}

function ProfilePage() {
  const { user, logout } = useAuth()
  const [recipes, setRecipes] = useState<Recipe[]>([])
  const [collections, setCollections] = useState<Collection[]>([])
  const [collectionName, setCollectionName] = useState('')
  const [message, setMessage] = useState('')
  const navigate = useNavigate()

  const load = () => {
    api.get<{ recipes: Recipe[] }>('/api/recipes').then(({ data }) => setRecipes(data.recipes))
    api.get<{ collections: Collection[] }>('/api/collections').then(({ data }) => setCollections(data.collections))
  }
  useEffect(() => { void load() }, [])

  const createCollection = async (event: FormEvent) => {
    event.preventDefault()
    if (!collectionName.trim()) return
    await api.post('/api/collections', { name: collectionName.trim(), recipeIds: [] })
    setCollectionName('')
    setMessage('Collection created')
    load()
  }

  const deleteRecipe = async (id: string) => {
    await api.delete(`/api/recipes/${id}`)
    setRecipes(recipes.filter((recipe) => recipe._id !== id))
  }

  const deleteCollection = async (id: string) => {
    await api.delete(`/api/collections/${id}`)
    setCollections(collections.filter((collection) => collection._id !== id))
  }

  return (
    <div className="page">
      <div className="profile-header">
        <div className="profile-avatar">{user?.name.charAt(0).toUpperCase()}</div>
        <div><p className="eyebrow">MY PROFILE</p><h1>{user?.name}</h1><p>{user?.email}</p></div>
        <button className="button secondary" onClick={() => { logout(); navigate('/') }}>Log out</button>
      </div>

      <section className="profile-section">
        <div className="section-heading"><div><p className="eyebrow">MY RECIPES</p><h2>Personal creations</h2></div><Link className="button small" to="/build"><Plus /> Create</Link></div>
        {recipes.length ? <div className="recipe-grid">{recipes.map((recipe) => (
          <article className="personal-card" key={recipe._id}>
            <Link to={`/recipes/${recipe._id}`}><RecipeImage recipe={recipe} /><h3>{recipe.title}</h3></Link>
            <Link className="personal-edit" to={`/build?edit=${recipe._id}`}>Edit</Link>
            <button onClick={() => deleteRecipe(recipe._id)} aria-label={`Delete ${recipe.title}`}><Trash2 /></button>
          </article>
        ))}</div> : <div className="compact-empty">No personal recipes yet.</div>}
      </section>

      <section className="profile-section">
        <div className="section-heading"><div><p className="eyebrow">COLLECTIONS</p><h2>Organise your favourites</h2></div></div>
        <form className="collection-form" onSubmit={createCollection}>
          <input value={collectionName} onChange={(event) => setCollectionName(event.target.value)} placeholder="Collection name" />
          <button className="button" type="submit">Create collection</button>
        </form>
        {message && <p className="success-message">{message}</p>}
        <div className="collection-grid">{collections.map((collection) => (
          <article className="collection-card" key={collection._id}>
            <span><Library /></span><div><h3>{collection.name}</h3><p>{collection.recipeIds.length} recipes</p></div>
            <button onClick={() => deleteCollection(collection._id)} aria-label={`Delete ${collection.name}`}><Trash2 /></button>
          </article>
        ))}</div>
      </section>
    </div>
  )
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Shell><Dashboard /></Shell>} />
      <Route path="/search" element={<Shell><SearchPage /></Shell>} />
      <Route path="/build" element={<Shell><BuilderPage /></Shell>} />
      <Route path="/recipes/:id" element={<Shell><RecipeDetailPage /></Shell>} />
      <Route path="/favourites" element={<Shell><Protected><FavouritesPage /></Protected></Shell>} />
      <Route path="/pantry" element={<Shell><Protected><PantryPage /></Protected></Shell>} />
      <Route path="/profile" element={<Shell><Protected><ProfilePage /></Protected></Shell>} />
      <Route path="/login" element={<AuthPage mode="login" />} />
      <Route path="/register" element={<AuthPage mode="register" />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AuthProvider>
  )
}
