/** "Remember this device": on by default; skips the code on this browser for a while. */
export function RememberDevice({ days }: { days: number }) {
  return (
    <label className="cp-check cp-auth__remember">
      <input type="checkbox" name="remember" value="1" defaultChecked />
      <span>
        {`Remember this device for ${days} days. Don’t tick this on a shared or public computer.`}
      </span>
    </label>
  )
}
