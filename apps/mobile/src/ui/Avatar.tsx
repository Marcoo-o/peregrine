import { useState } from 'react'
import { Image, Text, View } from 'react-native'
import { parseAddress } from '@peregrine/smtp/headers'
import { senderName } from '../senderName'
import { avatarColor, initialsOf } from './avatarColor'
import { FONT } from './fonts'
import { usePhoto } from './photos'
import { useTheme } from './useTheme'

/**
 * The picture of who a message is from: the one their contact has in the address book, where the user allowed reading it, and else their initials on a colour
 * of the world that was chosen. A rounded square, with no ring around it. A picture that cannot be shown is the initials, not a hole.
 */
export function Avatar(props: { sender: string; size?: number }) {
  const { style } = useTheme()
  const size = props.size ?? 40
  const name = senderName(props.sender)
  const { address } = parseAddress(props.sender)
  const uri = usePhoto(address)
  const [failed, setFailed] = useState<string | null>(null)
  const showPhoto = uri !== undefined && failed !== uri
  return (
    <View
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      style={{
        width: size,
        height: size,
        borderRadius: Math.round(size * 0.35),
        overflow: 'hidden',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: avatarColor(name || address, style)
      }}
    >
      {showPhoto ? (
        <Image source={{ uri }} style={{ width: size, height: size }} onError={() => setFailed(uri)} accessibilityIgnoresInvertColors />
      ) : (
        <Text style={{ color: '#ffffff', fontFamily: FONT.bold, fontSize: Math.round(size * 0.36) }}>{initialsOf(name || address)}</Text>
      )}
    </View>
  )
}
