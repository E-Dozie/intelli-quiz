import React, { useState } from 'react';
import { useAuth } from './AuthContext';
import Spinner from './Spinner';
import styles from './AuthForm.module.css';
import { Logo } from './common/Logo';
import Card from './common/Card';

const AuthForm: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLogin, setIsLogin] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { login, signup, signInWithGoogle } = useAuth();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      if (isLogin) {
        await login(email, password);
      } else {
        await signup(email, password);
      }
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError(null);
    setIsSubmitting(true);
    try {
      await signInWithGoogle();
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className={styles.authContainer}>
      <Card className={`w-full max-w-md ${styles.authCard}`}>
        <div>
          <h2 className={styles.title}>
            <span className="self-center">
              <Logo/>
            </span>
            {isLogin ? 'Welcome Back' : 'Create your account'}
          </h2>
          <p className={styles.subtitle}>
            {isLogin ? "Don't have an account? " : 'Already have an account? '}
            <button
              type="button"
              onClick={() => setIsLogin(!isLogin)}
              className={styles.link}
              disabled={isSubmitting}
            >
              {isLogin ? 'Sign Up' : 'Log in'}
            </button>
          </p>
        </div>

        <form onSubmit={handleSubmit} className={styles.form}>
          <div className={styles.inputGroup}>
            <label className="sr-only" htmlFor="email-address">Email address</label>
            <input
              id="email-address"
              name="email"
              type="email"
              autoComplete="email"
              required
              className={`${styles.formInput} ${styles.formInputFirst}`}
              placeholder="Email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={isSubmitting}
            />
            <label className="sr-only" htmlFor="password">Password</label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              className={`${styles.formInput} ${styles.formInputLast}`}
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={isSubmitting}
            />
          </div>

          {error && <p className="text-red-500 text-center mb-4">Invalid Credentials. Please try again.</p>}

          <div>
            <button type="submit" className={styles.submitButton} disabled={isSubmitting}>
              {isSubmitting ? <Spinner /> : (isLogin ? 'Log In' : 'Create Account')}
            </button>
          </div>
        </form>

        <div className={styles.divider}>
          <div className={styles.dividerLine} />
          <div className={styles.dividerTextContainer}>
            <span className={styles.dividerText}>Or continue with</span>
          </div>
        </div>

        <div className={styles.socialLogins}>
          <button onClick={handleGoogleSignIn} className={styles.socialButton} disabled={isSubmitting}>
            <svg aria-hidden="true" className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
            <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"></path><path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"></path><path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" fill="#FBBC05"></path><path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"></path><path d="M1 1h22v22H1z" fill="none"></path>
            </svg>
            Sign in with Google
          </button>
        </div>
      </Card>
    </div>
  );
};

export default AuthForm;
