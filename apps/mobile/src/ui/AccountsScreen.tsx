import { useRef } from 'react'
import { Animated, FlatList, Text, View } from 'react-native'
import type { Account } from '../accounts'
import type { AccountsState } from '../app/screens'
import { Button } from './controls'
import { useDrawer } from './drawer'
import { ListHero } from './ListHero'
import { GlobalResults, useGlobalSearch } from './globalSearch'
import { ListRow } from './ListRow'
import { useStyles } from './useStyles'
import { t, tn } from '../i18n'

/** The line under the name of an account: its address, unless that is the name already, which is what an account is called by default. */
function addressLine(account: Account): string | undefined {
  const address = account.emailAddress || account.imapHost
  return address === account.displayName ? undefined : address
}

/**
 * The accounts, as a list to open one from. The ways to the lists of all of them, to the search and to the settings
 * are those of every list: the head and the sidebar.
 */
export function AccountsScreen(props: {
  state: AccountsState
  onOpen: (account: Account) => void
  onAdd: () => void
  onSettings: () => void
}) {
  const styles = useStyles()
  const drawer = useDrawer()
  const scrollY = useRef(new Animated.Value(0)).current
  const search = useGlobalSearch()
  const { accounts, error } = props.state
  return (
    <View style={styles.fill}>
      <ListHero
        title={t('Konten')}
        subtitle={tn(accounts.length, '{count} Konto', '{count} Konten')}
        scrollY={scrollY}
        onMenu={drawer.open}
        onSearch={search.open}
        search={search.hero}
        onSettings={props.onSettings}
      />
      {search.active ? <GlobalResults search={search} showPreview /> : null}
      <View style={styles.bleedPad}>{error && !search.active ? <Text style={styles.error}>{error}</Text> : null}</View>
      <FlatList
        style={search.active ? { display: 'none' } : undefined}
        data={accounts}
        contentContainerStyle={styles.bleedPad}
        onScroll={(event) => scrollY.setValue(event.nativeEvent.contentOffset.y)}
        scrollEventThrottle={16}
        keyExtractor={(account) => account.id}
        renderItem={({ item }) => <ListRow title={item.displayName} meta={addressLine(item)} color={item.color} onPress={() => props.onOpen(item)} />}
      />
      <View style={styles.bleedPad}>
        <Button label={t('Konto hinzufügen')} variant="secondary" onPress={props.onAdd} />
      </View>
    </View>
  )
}
