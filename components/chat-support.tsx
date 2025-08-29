"use client"

import { useState, useRef, useEffect, type FormEvent } from "react"
import { Send } from "lucide-react"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

type Message = {
  id: string
  content: string
  sender: "user" | "support"
  timestamp: Date
}

export function ChatSupport() {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "init-1",
      content: "Hello! How can I help you today?",
      sender: "support",
      timestamp: new Date(Date.now() - 5 * 60 * 1000),
    },
  ])
  const [input, setInput] = useState("")
  const viewportRef = useRef<HTMLDivElement | null>(null)

  // Auto-scroll to the bottom whenever messages update
  useEffect(() => {
    const vp = viewportRef.current
    if (vp) {
      vp.scrollTop = vp.scrollHeight
    }
  }, [messages])

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    const trimmed = input.trim()
    if (!trimmed) return

    const userMessage: Message = {
      id: crypto.randomUUID(),
      content: trimmed,
      sender: "user",
      timestamp: new Date(),
    }
    setMessages((prev) => [...prev, userMessage])
    setInput("")

    // Simulate support response
    setTimeout(() => {
      const replies = [
        "I'll check that for you right away.",
        "Thanks for reaching out. How else can I assist you?",
        "Let me connect you with our technical team.",
        "We’re on it! Expect an update soon.",
      ]
      const supportMessage: Message = {
        id: crypto.randomUUID(),
        content: replies[Math.floor(Math.random() * replies.length)],
        sender: "support",
        timestamp: new Date(),
      }
      setMessages((prev) => [...prev, supportMessage])
    }, 1200)
  }

  return (
    <Card className="flex h-[500px] flex-col">
      <CardHeader>
        <CardTitle>Ready Ride Support</CardTitle>
      </CardHeader>

      {/* Chat history */}
      <CardContent className="flex-1 p-0 overflow-hidden">
        <ScrollArea className="h-full px-4 py-2" ref={viewportRef}>
          <div className="flex flex-col gap-4">
            {messages.map((msg) => (
              <div key={msg.id} className={cn("flex", msg.sender === "user" ? "justify-end" : "justify-start")}>
                <div
                  className={cn(
                    "max-w-[75%] rounded-lg px-3 py-2 text-sm",
                    msg.sender === "user" ? "bg-primary text-primary-foreground" : "bg-muted",
                  )}
                >
                  {msg.content}
                </div>
              </div>
            ))}
          </div>
        </ScrollArea>
      </CardContent>

      {/* Input */}
      <form onSubmit={handleSubmit} className="flex gap-2 border-t p-4">
        <Input
          placeholder="Type your message..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          className="flex-1"
        />
        <Button type="submit" size="icon" disabled={!input.trim()}>
          <Send className="h-4 w-4" />
        </Button>
      </form>
    </Card>
  )
}
